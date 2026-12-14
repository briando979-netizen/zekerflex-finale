import ProximityReader
import StripeTerminal
import UIKit
import WebKit

/// Tap to Pay on iPhone: de klant houdt zijn pas of telefoon tegen de iPhone van de bezorger.
///
/// De werkpagina van de winkel vraagt erom via de brug `window.webkit.messageHandlers.tapToPay` met alleen het id van
/// de bestelling en de aanmelding van de bezorger. Het bedrag komt van de server, nooit van de pagina of de telefoon.
/// Deze klas haalt bij de server een verbindingscode en de betaling op, verbindt de lezer in de iPhone, int de
/// betaling met Stripe Terminal en meldt het resultaat terug aan de pagina (`zbTapStand` en `zbTapKlaar`). Of er echt
/// betaald is, kijkt de server daarna zelf na bij Stripe.
@MainActor
final class PinBrug: NSObject {
    static let brugNaam = "tapToPay"

    /// Staat Tap to Pay aan in deze bouw? Dat kan pas als het ondertekenprofiel het recht van Apple bevat
    /// (zie ZB_TAP_TO_PAY in project.yml). Staat het uit, dan meldt de app de brug niet en blijft de knop weg.
    static var staatAan: Bool {
        let waarde = (Bundle.main.object(forInfoDictionaryKey: "ZBTapToPay") as? String) ?? ""
        return waarde.uppercased() == "YES"
    }

    /// Het stukje script dat de pagina vertelt dat ze in de iPhone-app draait en of de brug er is.
    static var paginaVlag: String {
        let versie = (Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String) ?? ""
        let veilig = versie.filter { $0.isNumber || $0 == "." }
        return "window.zbApp = Object.freeze({ app: 'ios', versie: '\(veilig)', tapToPay: \(staatAan ? "true" : "false") });"
    }

    weak var webView: WKWebView?
    weak var scherm: UIViewController?

    private struct Antwoord: Sendable {
        var status = 0
        var fout: String?
        var geheim: String?
        var locatie: String?
        var secret: String?
        var bedrag = 0
        var nr = ""
    }

    private let net = URLSession(configuration: .ephemeral)
    private var kop: [String: String] = [:]
    private var gestart = false
    private var bezigId: String?
    private var gestopt = false
    private var locatie = ""
    private var zoekt: Cancelable?
    private var lopend: Cancelable?
    private var verbindt = false
    private var naVerbinden: ((Error?) -> Void)?
    private var tokenFout: String?

    // MARK: berichten van de pagina

    /// Een bericht van de werkpagina. De afzender is al gecontroleerd (alleen de eigen site, alleen het hoofdvenster).
    func ontvang(_ lijf: [String: Any]) {
        guard Self.staatAan, let actie = lijf["actie"] as? String else { return }
        switch actie {
        case "betaal":
            guard let id = lijf["id"] as? String, !id.isEmpty, id.count <= 80 else { return }
            neemKop(lijf["kop"] as? [String: Any])
            betaal(id)
        case "stop":
            stop()
        case "uitleg":
            toonUitleg()
        default:
            break
        }
    }

    /// De aanmelding van de bezorger, zoals de pagina die zelf ook naar de server stuurt. Alleen de bekende koppen,
    /// alleen in het geheugen, en ze gaan alleen naar de eigen server van de winkel.
    private func neemKop(_ ruw: [String: Any]?) {
        var nieuw: [String: String] = [:]
        for naam in ["x-sessie", "x-pin", "x-naam"] {
            guard let waarde = ruw?[naam] as? String, !waarde.isEmpty, waarde.count <= 300 else { continue }
            guard waarde.unicodeScalars.allSatisfy({ $0.value > 32 && $0.value < 127 }) else { continue }
            nieuw[naam] = waarde
        }
        kop = nieuw
    }

    // MARK: de betaling

    private func betaal(_ id: String) {
        if let bezig = bezigId {
            if bezig != id { meld("zbTapKlaar", ["id": id, "ok": false, "fout": "Er loopt al een betaling voor een andere bestelling."]) }
            return
        }
        bezigId = id
        gestopt = false
        tokenFout = nil
        stand("Even geduld, we zetten de betaling klaar…")
        vraag("/api/werk/tap/betaling", id: id) { [weak self] a in
            guard let self, self.bezigId == id else { return }
            if self.gestopt { return self.klaar(id, ok: false, fout: "De betaling is gestopt.") }
            guard a.status == 200, let geheim = a.geheim, let plek = a.locatie, !plek.isEmpty else {
                let reden = a.fout ?? (a.status == 0 ? "Geen verbinding met de winkel. Kijk of je internet aan staat." : "De betaling klaarzetten lukte niet. Probeer het opnieuw of gebruik de QR-code.")
                return self.klaar(id, ok: false, fout: reden)
            }
            self.locatie = plek
            self.meld("zbTapStand", ["id": id, "tekst": "Telefoon klaarmaken om te pinnen…", "bedrag": a.bedrag, "nr": a.nr])
            self.verbind { [weak self] fout in
                guard let self, self.bezigId == id else { return }
                if let fout { return self.klaar(id, ok: false, fout: self.melding(fout)) }
                self.inn(id, geheim)
            }
        }
    }

    private func inn(_ id: String, _ geheim: String) {
        if gestopt { return klaar(id, ok: false, fout: "De betaling is gestopt.") }
        stand("Laat de klant zijn pas of telefoon tegen de bovenkant van jouw iPhone houden.")
        Terminal.shared.retrievePaymentIntent(clientSecret: geheim) { [weak self] betaling, fout in
            guard let self, self.bezigId == id else { return }
            guard let betaling else { return self.klaar(id, ok: false, fout: self.melding(fout)) }
            if self.gestopt { return self.klaar(id, ok: false, fout: "De betaling is gestopt.") }
            self.lopend = Terminal.shared.collectPaymentMethod(betaling) { [weak self] metPas, fout in
                guard let self, self.bezigId == id else { return }
                self.lopend = nil
                guard let metPas else { return self.klaar(id, ok: false, fout: self.melding(fout)) }
                self.stand("De betaling wordt verwerkt…")
                self.lopend = Terminal.shared.confirmPaymentIntent(metPas) { [weak self] bevestigd, fout in
                    guard let self, self.bezigId == id else { return }
                    self.lopend = nil
                    if bevestigd != nil { return self.klaar(id, ok: true, fout: nil) }
                    if let fout, fout.paymentIntent == nil {
                        // geen antwoord van de betaaldienst: we weten niet of er betaald is, de server kijkt het na
                        return self.klaar(id, ok: false, fout: "We kregen geen antwoord van de betaaldienst. Kijk of de bestelling op betaald springt voordat je opnieuw pint.")
                    }
                    self.klaar(id, ok: false, fout: self.melding(fout))
                }
            }
        }
    }

    private func stop() {
        guard bezigId != nil else { return }
        gestopt = true
        zoekt?.cancel { _ in }
        lopend?.cancel { _ in }
    }

    private func klaar(_ id: String, ok: Bool, fout: String?) {
        bezigId = nil
        lopend = nil
        gestopt = false
        var uit: [String: Any] = ["id": id, "ok": ok]
        if let fout { uit["fout"] = fout }
        meld("zbTapKlaar", uit)
    }

    private func stand(_ tekst: String) {
        guard let id = bezigId else { return }
        meld("zbTapStand", ["id": id, "tekst": tekst])
    }

    /// Roept een functie van de pagina aan met gegevens als JSON.
    private func meld(_ functie: String, _ gegevens: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: gegevens), let json = String(data: data, encoding: .utf8) else { return }
        webView?.evaluateJavaScript("if (typeof window.\(functie) === 'function') { window.\(functie)(\(json)); }", completionHandler: nil)
    }

    // MARK: de lezer in de iPhone

    private func verbind(_ klaar: @escaping (Error?) -> Void) {
        if !gestart {
            Terminal.initWithTokenProvider(self)
            gestart = true
        }
        let terminal = Terminal.shared
        if terminal.connectedReader != nil { return klaar(nil) }
        if naVerbinden != nil || verbindt {
            return klaar(NSError(domain: "com.zekerflex.bezorger.tap", code: 1, userInfo: [NSLocalizedDescriptionKey: "De telefoon is nog bezig met klaarmaken. Probeer het over een paar tellen opnieuw."]))
        }
        naVerbinden = klaar
        do {
            let zoeken = try TapToPayDiscoveryConfigurationBuilder().build()
            zoekt = terminal.discoverReaders(zoeken, delegate: self) { [weak self] fout in
                guard let self else { return }
                self.zoekt = nil
                // zonder fout loopt het verbinden nog; met een fout (ook: gestopt) is het hier klaar
                if let fout, !self.verbindt { self.verbonden(fout) }
            }
        } catch {
            verbonden(error)
        }
    }

    private func gevonden(_ lezers: [Reader]) {
        guard naVerbinden != nil, !verbindt else { return }
        guard let lezer = lezers.first else {
            zoekt?.cancel { _ in }
            return verbonden(NSError(domain: "com.zekerflex.bezorger.tap", code: 2, userInfo: [NSLocalizedDescriptionKey: "Deze iPhone kan niet pinnen. Het kan vanaf een iPhone XS met de nieuwste iOS."]))
        }
        verbindt = true
        do {
            let instelling = try TapToPayConnectionConfigurationBuilder(delegate: self, locationId: locatie).build()
            Terminal.shared.connectReader(lezer, connectionConfig: instelling) { [weak self] _, fout in
                guard let self else { return }
                self.verbindt = false
                self.verbonden(fout)
            }
        } catch {
            verbindt = false
            verbonden(error)
        }
    }

    private func verbonden(_ fout: Error?) {
        let na = naVerbinden
        naVerbinden = nil
        na?(fout)
    }

    // MARK: verbinding met de server van de winkel

    private func vraag(_ pad: String, id: String?, klaar: @escaping @MainActor (Antwoord) -> Void) {
        guard let url = URL(string: "https://\(WebViewController.host)\(pad)") else { return klaar(Antwoord()) }
        var verzoek = URLRequest(url: url)
        verzoek.httpMethod = "POST"
        verzoek.timeoutInterval = 25
        verzoek.setValue("application/json", forHTTPHeaderField: "Content-Type")
        for (naam, waarde) in kop { verzoek.setValue(waarde, forHTTPHeaderField: naam) }
        var lijf: [String: String] = [:]
        if let id { lijf["id"] = id }
        verzoek.httpBody = try? JSONSerialization.data(withJSONObject: lijf)
        let taak = net.dataTask(with: verzoek) { data, antwoord, _ in
            var a = Antwoord()
            a.status = (antwoord as? HTTPURLResponse)?.statusCode ?? 0
            if let data, let d = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] {
                a.fout = d["fout"] as? String
                a.geheim = d["geheim"] as? String
                a.locatie = d["locatie"] as? String
                a.secret = d["secret"] as? String
                a.bedrag = (d["bedrag"] as? Int) ?? 0
                a.nr = (d["nr"] as? String) ?? ""
            }
            let uit = a
            Task { @MainActor in klaar(uit) }
        }
        taak.resume()
    }

    private func haalToken(_ completion: @escaping ConnectionTokenCompletionBlock) {
        vraag("/api/werk/tap/token", id: nil) { [weak self] a in
            if a.status == 200, let secret = a.secret, !secret.isEmpty {
                self?.tokenFout = nil
                return completion(secret, nil)
            }
            let reden = a.fout ?? (a.status == 0 ? "Geen verbinding met de winkel. Kijk of je internet aan staat." : "De verbinding met de winkel lukt niet. Log opnieuw in en probeer het nog eens.")
            self?.tokenFout = reden
            completion(nil, NSError(domain: "com.zekerflex.bezorger.tap", code: a.status, userInfo: [NSLocalizedDescriptionKey: reden]))
        }
    }

    // MARK: meldingen in het Nederlands

    private func melding(_ fout: Error?) -> String {
        guard let fout else { return "Het pinnen is niet gelukt. Probeer het opnieuw of gebruik de QR-code." }
        let f = fout as NSError
        if f.domain == "com.zekerflex.bezorger.tap" { return f.localizedDescription }
        if f.domain == NSURLErrorDomain { return "Geen verbinding. Kijk of je internet aan staat en probeer het opnieuw." }
        switch f.code {
        case 2020: return "De betaling is gestopt."
        case 2021: return "Het pinnen is afgebroken. Probeer het opnieuw als de klant klaar staat."
        case 2200: return "Zet locatie aan voor deze app (Instellingen, ZF Bezorger, Locatie). Zonder locatie mag je niet pinnen."
        case 2900: return "Deze versie van de app mag nog niet pinnen. Werk de app bij of gebruik de QR-code."
        case 1870, 2910, 3030, 3850: return "Deze iPhone kan nu niet pinnen. Werk iOS en de app bij; het kan vanaf een iPhone XS."
        case 2920: return "Zet een toegangscode op je iPhone. Zonder code mag je niet pinnen."
        case 2930: return "Pinnen kan niet tijdens een telefoongesprek."
        case 2960: return "Log op deze iPhone in bij iCloud. Dat is nodig om de voorwaarden van Apple te accepteren."
        case 2970, 3930, 3940: return "De voorwaarden van Apple voor pinnen op de iPhone zijn nog niet geaccepteerd. Dat doet de eigenaar van de winkel één keer."
        case 3010: return "De telefoon is nog bezig. Probeer het over een paar tellen opnieuw."
        case 3100: return "NFC staat uit op deze iPhone. Zonder NFC kan de klant zijn pas niet tegen je telefoon houden."
        case 3900, 3905: return "Het pinnen werd onderbroken. Houd de app open en probeer het opnieuw."
        case 3910: return "De iPhone kon het pinnen niet klaarzetten. Probeer het opnieuw."
        case 3920, 3950, 3960, 3970: return "Pinnen op deze iPhone is voor de winkel geblokkeerd. Meld het bij de winkel en gebruik de QR-code."
        case 6000, 6500: return "De pas is geweigerd. Vraag de klant om een andere pas of gebruik de QR-code."
        case 9000, 10106: return "Geen internet. Kijk of je verbinding hebt en probeer het opnieuw."
        case 1510, 1511, 9050, 9051, 9052: return tokenFout ?? "De verbinding met de winkel lukt niet. Log opnieuw in en probeer het nog eens."
        case 9020, 9030, 9041: return "De betaaldienst reageert nu niet goed. Probeer het opnieuw of gebruik de QR-code."
        default: return "Het pinnen is niet gelukt (code \(f.code)). Probeer het opnieuw of gebruik de QR-code."
        }
    }

    // MARK: uitleg voor de bezorger

    /// Laat de uitleg van Apple zien over hoe de klant zijn pas tegen de iPhone houdt (vanaf iOS 18), anders een
    /// korte eigen uitleg.
    private func toonUitleg() {
        guard var boven = scherm else { return }
        while let volgende = boven.presentedViewController { boven = volgende }
        if #available(iOS 18.0, *) {
            let vanaf = boven
            Task { @MainActor [weak self] in
                do {
                    let ontdekken = ProximityReaderDiscovery()
                    let inhoud = try await ontdekken.content(for: .payment(.howToTap))
                    try await ontdekken.presentContent(inhoud, from: vanaf)
                } catch {
                    self?.toonEigenUitleg(vanaf)
                }
            }
        } else {
            toonEigenUitleg(boven)
        }
    }

    private func toonEigenUitleg(_ vanaf: UIViewController) {
        guard vanaf.presentedViewController == nil, vanaf.view.window != nil else { return }
        let tekst = "Tik op 'Pin tegen mijn telefoon'. Jouw iPhone laat het bedrag zien. De klant houdt zijn pas, telefoon of horloge plat tegen de bovenkant van jouw iPhone tot je een vinkje ziet. Soms vraagt de iPhone de klant om zijn pincode."
        let venster = UIAlertController(title: "Zo werkt pinnen op je iPhone", message: tekst, preferredStyle: .alert)
        venster.addAction(UIAlertAction(title: "OK", style: .default))
        vanaf.present(venster, animated: true)
    }
}

// MARK: - wat Stripe Terminal van de app vraagt

extension PinBrug: ConnectionTokenProvider {
    /// Stripe vraagt hier zelf om als hij een verbindingscode nodig heeft; die komt van de server van de winkel.
    nonisolated func fetchConnectionToken(_ completion: @escaping ConnectionTokenCompletionBlock) {
        Task { @MainActor in self.haalToken(completion) }
    }
}

extension PinBrug: DiscoveryDelegate {
    nonisolated func terminal(_ terminal: Terminal, didUpdateDiscoveredReaders readers: [Reader]) {
        Task { @MainActor in self.gevonden(readers) }
    }
}

extension PinBrug: TapToPayReaderDelegate {
    nonisolated func tapToPayReaderDidAcceptTermsOfService(_ reader: Reader) {}

    /// De eerste keer zet de iPhone het pinnen klaar; dat kan een paar minuten duren.
    nonisolated func reader(_ reader: Reader, didStartInstallingUpdate update: ReaderSoftwareUpdate, cancelable: Cancelable?) {
        Task { @MainActor in self.stand("Je iPhone wordt klaargemaakt om te pinnen. De eerste keer kan dat een paar minuten duren…") }
    }

    nonisolated func reader(_ reader: Reader, didReportReaderSoftwareUpdateProgress progress: Float) {
        let procent = Int((max(0, min(1, progress)) * 100).rounded())
        Task { @MainActor in self.stand("Je iPhone wordt klaargemaakt om te pinnen: \(procent)%") }
    }

    nonisolated func reader(_ reader: Reader, didFinishInstallingUpdate update: ReaderSoftwareUpdate?, error: Error?) {}

    nonisolated func reader(_ reader: Reader, didRequestReaderInput inputOptions: ReaderInputOptions = []) {}

    nonisolated func reader(_ reader: Reader, didRequestReaderDisplayMessage displayMessage: ReaderDisplayMessage) {}

    nonisolated func reader(_ reader: Reader, didDisconnect reason: DisconnectReason) {}
}
