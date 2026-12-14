import CoreLocation
import Network
import UIKit
import WebKit

/// De bezorgers-app van Zeker Boodschappen: de werkpagina van de winkel in een eigen venster, met de plek van de
/// iPhone voor de route en het volgen door de klant. Links naar buiten (bellen, WhatsApp, een kaarten-app) gaan
/// naar het systeem. Pinnen tegen de iPhone (Tap to Pay) loopt via de brug in PinBrug.swift.
final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, CLLocationManagerDelegate {
    static let host = "boodschappen.zekerflex.com"
    static let startUrl = URL(string: "https://boodschappen.zekerflex.com/werk?app=ios")!

    private var webView: WKWebView!
    private let plek = CLLocationManager()
    private let netwerk = NWPathMonitor()
    private let offline = UIView()
    private var geladen = false
    private var pin: PinBrug?

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.031, green: 0.227, blue: 0.184, alpha: 1)

        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        // de pagina hoort dat ze in de iPhone-app draait, en of pinnen tegen de telefoon (Tap to Pay) in deze bouw zit
        cfg.userContentController.addUserScript(WKUserScript(source: PinBrug.paginaVlag, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if PinBrug.staatAan {
            cfg.userContentController.add(self, name: PinBrug.brugNaam)
        }
        webView = WKWebView(frame: .zero, configuration: cfg)
        if PinBrug.staatAan {
            let brug = PinBrug()
            brug.webView = webView
            brug.scherm = self
            pin = brug
        }
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])

        let ververs = UIRefreshControl()
        ververs.tintColor = .white
        ververs.addTarget(self, action: #selector(herlaad(_:)), for: .valueChanged)
        webView.scrollView.refreshControl = ververs

        bouwOffline()
        plek.delegate = self
        webView.load(URLRequest(url: Self.startUrl))

        netwerk.pathUpdateHandler = { [weak self] pad in
            guard pad.status == .satisfied else { return }
            DispatchQueue.main.async {
                guard let zelf = self, !zelf.offline.isHidden else { return }
                zelf.opnieuw()
            }
        }
        netwerk.start(queue: DispatchQueue.global(qos: .utility))
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        // de eerste keer vraagt iPhone of de app je plek mag gebruiken; daarna onthoudt hij het antwoord
        if plek.authorizationStatus == .notDetermined {
            plek.requestWhenInUseAuthorization()
        }
    }

    /// De app komt weer naar voren: haal de lijst met bestellingen opnieuw op.
    func weerActief() {
        guard geladen, offline.isHidden else { return }
        webView.evaluateJavaScript("if (typeof laad === 'function') { laad(); }", completionHandler: nil)
    }

    static func isEigen(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "https", let h = url.host?.lowercased() else { return false }
        return h == host
    }

    // MARK: berichten van de pagina (pinnen tegen de telefoon)

    /// Alleen de eigen werkpagina van de winkel, in het hoofdvenster en over https, mag de app laten pinnen.
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == PinBrug.brugNaam, message.frameInfo.isMainFrame else { return }
        let afzender = message.frameInfo.securityOrigin
        guard afzender.protocol == "https", afzender.host.lowercased() == Self.host else { return }
        guard let lijf = message.body as? [String: Any] else { return }
        pin?.ontvang(lijf)
    }

    // MARK: navigatie

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }
        if Self.isEigen(url) || url.scheme == "about" || url.scheme == "blob" {
            decisionHandler(.allow)
            return
        }
        // alleen een link waar de bezorger zelf op tikt gaat naar buiten (bellen, WhatsApp, kaarten-app)
        if navigationAction.targetFrame == nil || navigationAction.targetFrame?.isMainFrame == true {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
        decisionHandler(.cancel)
    }

    /// Een link die een nieuw venster vraagt (target=_blank): buiten de app openen.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if Self.isEigen(url) {
                webView.load(URLRequest(url: url))
            } else {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
            }
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        geladen = true
        offline.isHidden = true
        webView.scrollView.refreshControl?.endRefreshing()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        toonOffline(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        toonOffline(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    // MARK: meldingen van de pagina (alert, confirm, prompt)

    private func toon(_ vc: UIViewController) -> Bool {
        guard presentedViewController == nil, view.window != nil else { return false }
        present(vc, animated: true, completion: nil)
        return true
    }

    /// De camera voor het scannen van een tas: de eigen site van de winkel mag hem gebruiken zonder dat de app het
    /// elke keer opnieuw vraagt (iPhone zelf vraagt het de eerste keer).
    @available(iOS 15.0, *)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == Self.host && type == .camera ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        if !toon(a) { completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Annuleren", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        if !toon(a) { completionHandler(false) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { veld in
            veld.text = defaultText
            veld.keyboardType = .numberPad
        }
        a.addAction(UIAlertAction(title: "Annuleren", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        if !toon(a) { completionHandler(nil) }
    }

    // MARK: geen verbinding

    @objc private func herlaad(_ sender: UIRefreshControl) {
        if webView.url == nil {
            webView.load(URLRequest(url: Self.startUrl))
        } else {
            webView.reload()
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) { sender.endRefreshing() }
    }

    @objc private func opnieuw() {
        offline.isHidden = true
        if webView.url == nil || !geladen {
            webView.load(URLRequest(url: Self.startUrl))
        } else {
            webView.reload()
        }
    }

    private func toonOffline(_ error: Error) {
        let fout = error as NSError
        // een afgebroken laadbeurt (de bezorger tikte snel door) is geen storing
        if fout.domain == NSURLErrorDomain && fout.code == NSURLErrorCancelled { return }
        if fout.domain == "WebKitErrorDomain" && fout.code == 102 { return }
        webView.scrollView.refreshControl?.endRefreshing()
        offline.isHidden = false
        view.bringSubviewToFront(offline)
    }

    private func bouwOffline() {
        offline.backgroundColor = view.backgroundColor
        offline.isHidden = true
        offline.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(offline)

        let kop = UILabel()
        kop.text = "Geen verbinding"
        kop.textColor = .white
        kop.font = UIFont.systemFont(ofSize: 24, weight: .bold)
        kop.textAlignment = .center

        let uitleg = UILabel()
        uitleg.text = "Kijk of je internet aan staat. De app probeert het vanzelf opnieuw."
        uitleg.textColor = UIColor(white: 1, alpha: 0.8)
        uitleg.font = UIFont.systemFont(ofSize: 16)
        uitleg.numberOfLines = 0
        uitleg.textAlignment = .center

        let knop = UIButton(type: .system)
        knop.setTitle("Opnieuw proberen", for: .normal)
        knop.setTitleColor(UIColor(red: 0.031, green: 0.227, blue: 0.184, alpha: 1), for: .normal)
        knop.titleLabel?.font = UIFont.systemFont(ofSize: 17, weight: .semibold)
        knop.backgroundColor = UIColor(red: 0.31, green: 0.878, blue: 0.627, alpha: 1)
        knop.layer.cornerRadius = 26
        knop.addTarget(self, action: #selector(opnieuw), for: .touchUpInside)
        knop.heightAnchor.constraint(equalToConstant: 52).isActive = true

        let stapel = UIStackView(arrangedSubviews: [kop, uitleg, knop])
        stapel.axis = .vertical
        stapel.spacing = 16
        stapel.translatesAutoresizingMaskIntoConstraints = false
        offline.addSubview(stapel)

        NSLayoutConstraint.activate([
            offline.topAnchor.constraint(equalTo: view.topAnchor),
            offline.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            offline.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            offline.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            stapel.centerYAnchor.constraint(equalTo: offline.centerYAnchor),
            stapel.leadingAnchor.constraint(equalTo: offline.leadingAnchor, constant: 32),
            stapel.trailingAnchor.constraint(equalTo: offline.trailingAnchor, constant: -32),
        ])
    }
}
