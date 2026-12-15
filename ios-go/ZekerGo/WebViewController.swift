import CoreLocation
import Network
import UIKit
import WebKit

/// De app van ZekerFlex Go: go.zekerflex.com in een eigen venster, voor rit, huren en parkeren (klanten, chauffeurs,
/// verhuurders en monteurs). Alleen pagina's van go.zekerflex.com blijven in de app. Links naar buiten (de betaalpagina
/// van Stripe, bellen, e-mail, een kaarten-app, zekerflex.com) gaan naar Safari of de juiste app. Foto's kiezen of maken
/// (schade, een document, een reparatie) doet iPhone zelf via het bestandsveld van de pagina.
final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, CLLocationManagerDelegate {
    static let host = "go.zekerflex.com"
    static let startUrl = URL(string: "https://go.zekerflex.com/?app=ios")!

    private static let achtergrond = UIColor(red: 0.063, green: 0.098, blue: 0.208, alpha: 1)
    private static let geel = UIColor(red: 1.000, green: 0.757, blue: 0.271, alpha: 1)

    private var webView: WKWebView!
    private let plek = CLLocationManager()
    private let netwerk = NWPathMonitor()
    private let offline = UIView()
    private var geladen = false

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Self.achtergrond

        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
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

    static func isEigen(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "https", let h = url.host?.lowercased() else { return false }
        return h == host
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
        // alleen een link waar de gebruiker zelf op tikt gaat naar buiten (betalen, bellen, mailen, kaarten-app)
        if navigationAction.targetFrame == nil || navigationAction.targetFrame?.isMainFrame == true {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
        }
        decisionHandler(.cancel)
    }

    /// Een link die een nieuw venster vraagt (target=_blank): een eigen pagina opent in de app, de rest buiten de app.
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

    /// De camera (bijvoorbeeld om de code op een voertuig te scannen): alleen de eigen site van Go mag hem gebruiken, zonder
    /// dat de app het elke keer opnieuw vraagt (iPhone zelf vraagt het de eerste keer). Microfoon blijft geweigerd.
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
        // een afgebroken laadbeurt (de gebruiker tikte snel door) is geen storing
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
        knop.setTitleColor(Self.achtergrond, for: .normal)
        knop.titleLabel?.font = UIFont.systemFont(ofSize: 17, weight: .semibold)
        knop.backgroundColor = Self.geel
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
