/* =====================================================================
   SERVICE-WORKER.JS — o que transforma o site em app instalável (PWA)
   ---------------------------------------------------------------------
   O service worker é um script que o navegador mantém rodando "por
   trás" do site. Ele permite:
   1. Instalar o site na tela inicial do celular (como um aplicativo);
   2. Receber NOTIFICAÇÕES PUSH mesmo com o app fechado (sistema real);
   3. Abrir telas já visitadas mesmo com internet ruim.

   Estratégia "rede primeiro": tenta buscar a versão mais nova; se a
   internet falhar, usa a cópia guardada. Assim a dona nunca vê uma
   versão desatualizada do protótipo.
   ===================================================================== */

const CACHE = "salao-estrelas-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (evento) => {
  const req = evento.request;
  if (req.method !== "GET" || !req.url.startsWith(self.location.origin)) return;
  evento.respondWith(
    fetch(req)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(req, copia));
        return resp;
      })
      .catch(() => caches.match(req))
  );
});

/* ---- Notificação push (usado no sistema real) ----
   O back-end Node envia a mensagem com a biblioteca "web-push";
   o navegador acorda este arquivo, que mostra a notificação. */
self.addEventListener("push", (evento) => {
  const dados = evento.data ? evento.data.json() : { titulo: "Salão das Estrelas", corpo: "Nova solicitação de agendamento" };
  evento.waitUntil(self.registration.showNotification(dados.titulo, {
    body: dados.corpo,
    icon: "img/icones/icone-192.png",
    badge: "img/icones/favicon.png",
    data: { url: dados.url || "painel/solicitacoes.html" },
  }));
});

/* Ao tocar na notificação, abre a tela de solicitações */
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  evento.waitUntil(self.clients.openWindow(evento.notification.data?.url || "./"));
});
