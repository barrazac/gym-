(function () {
  var container = document.getElementById('chat-messages');
  var input     = document.getElementById('user-input');
  var sendBtn   = document.getElementById('send-btn');

  if (!container || !input || !sendBtn) return;

  var gymName = window.__gymName__ || 'Mi Gimnasio';

  function scroll() { container.scrollTop = container.scrollHeight; }

  function addMsg(htmlOrText, cls, isHtml) {
    var d = document.createElement('div');
    d.className = 'message ' + cls;
    if (isHtml) d.innerHTML = htmlOrText;
    else d.textContent = htmlOrText;
    container.appendChild(d);
    scroll();
  }

  function showTyping() {
    var d = document.createElement('div');
    d.className = 'typing-indicator';
    d.id = 'typing-ind';
    d.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
    container.appendChild(d);
    scroll();
  }

  function removeTyping() {
    var t = document.getElementById('typing-ind');
    if (t) t.remove();
  }

  function showQuickReplies() {
    var qr = document.createElement('div');
    qr.className = 'chat-quick-replies';
    qr.id = 'quick-replies';
    qr.innerHTML =
      '<p class="qr-label">Elige un tema o escribe tu pregunta:</p>' +
      '<div class="qr-group"><span class="qr-group-title">?? Soy nuevo en el gym</span><div class="qr-chips">' +
        '<button class="qr-chip" data-msg="¿Por dónde empiezo si nunca he hecho ejercicio?">¿Por dónde empiezo?</button>' +
        '<button class="qr-chip" data-msg="¿Qué ejercicios son buenos para principiantes?">Ejercicios para principiantes</button>' +
        '<button class="qr-chip" data-msg="¿Cuántos días a la semana debería entrenar?">¿Cuántos días entreno?</button>' +
        '<button class="qr-chip" data-msg="¿Qué debo comer antes de entrenar?">Nutrición básica</button>' +
        '<button class="qr-chip" data-msg="¿Cómo me inscribo en el gimnasio?">¿Cómo me inscribo?</button>' +
      '</div></div>' +
      '<div class="qr-group"><span class="qr-group-title">?? Ya entreno con regularidad</span><div class="qr-chips">' +
        '<button class="qr-chip" data-msg="¿Cómo puedo aumentar mi masa muscular?">Ganar masa muscular</button>' +
        '<button class="qr-chip" data-msg="¿Qué rutinas avanzadas tienen disponibles?">Rutinas avanzadas</button>' +
        '<button class="qr-chip" data-msg="¿Cómo puedo medir mi progreso?">Medir mi progreso</button>' +
        '<button class="qr-chip" data-msg="¿Tienen clases grupales o especializadas?">Clases grupales</button>' +
        '<button class="qr-chip" data-msg="¿Cuáles son los horarios del gimnasio?">Horarios</button>' +
      '</div></div>';
    container.appendChild(qr);
    scroll();
    qr.querySelectorAll('.qr-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var msg = chip.getAttribute('data-msg');
        qr.remove();
        addMsg(msg, 'user-message', false);
        fetchResponse(msg);
      });
    });
  }

  function fetchResponse(text) {
    showTyping();
    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensaje: text })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        removeTyping();
        var resp = (data.respuesta || 'Lo siento, no entendi eso.').replace(/\n/g, '<br>');
        addMsg(resp, 'bot-message', true);
      })
      .catch(function () {
        removeTyping();
        addMsg('Hubo un problema de conexion. Intenta de nuevo.', 'bot-message', false);
      });
  }

  function sendMessage() {
    var text = input.value.trim();
    if (!text) return;
    var qr = document.getElementById('quick-replies');
    if (qr) qr.remove();
    addMsg(text, 'user-message', false);
    input.value = '';
    fetchResponse(text);
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') sendMessage();
  });

  // Arranque: puntitos 5 segundos, luego saludo
  showTyping();
  setTimeout(function () {
    removeTyping();
    addMsg('¡Hola! ?? Soy <b>Mirha</b>, la asistente de <b>' + gymName + '</b>. ¿En qué te puedo ayudar hoy?', 'bot-message', true);
    showQuickReplies();
    input.disabled = false;
    sendBtn.disabled = false;
    input.placeholder = 'Escribir un mensaje...';
    input.focus();
  }, 5000);

})();
