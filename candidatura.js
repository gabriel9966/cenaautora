// ===== PREENCHER ANTES DE PUBLICAR =====
// 1) Crie um formulário em https://formspree.io e cole o endpoint abaixo
//    (ex.: 'https://formspree.io/f/abcdwxyz').
// 2) Informe o WhatsApp da agência só com números, com país e DDD (ex.: '5511900000000').
const FORM_ENDPOINT = 'FORM_ENDPOINT';
const WHATSAPP_NUMBER = 'WHATSAPP_NUMBER';
// =======================================

const recipient = 'cenaautora@gmail.com';
const form = document.querySelector('#formulario');
const steps = Array.from(form.querySelectorAll('.wiz-step'));
const counter = document.querySelector('#contador');
const bar = document.querySelector('#barra');
const progress = form.querySelector('[role="progressbar"]');
const backButton = document.querySelector('#voltar');
const nextButton = document.querySelector('#avancar');
const alternative = document.querySelector('#alternativa');
const messageField = document.querySelector('#mensagem');
const emailLink = document.querySelector('#enviar-email');
const copyButton = document.querySelector('#copiar-mensagem');
const alternativeStatus = document.querySelector('#status-alternativa');
const errorBox = document.querySelector('#erro');
const success = document.querySelector('#sucesso');
const whatsappLink = document.querySelector('#whatsapp-link');

const endpointReady = /^https:\/\/formspree\.io\/f\/\w+/.test(FORM_ENDPOINT);
const whatsappReady = /^\d{10,15}$/.test(WHATSAPP_NUMBER);
const lastIndex = steps.length - 1;
let current = 0;

const pad = (n) => String(n).padStart(2, '0');

function showError(text) {
  errorBox.textContent = text;
  errorBox.hidden = false;
}

function render(focus) {
  steps.forEach((step, i) => { step.hidden = i !== current; });
  const percent = Math.round(((current + 1) / steps.length) * 100);
  bar.style.width = `${percent}%`;
  progress.setAttribute('aria-valuenow', String(percent));
  counter.textContent = `Cena ${pad(current + 1)} de ${pad(steps.length)}`;
  backButton.hidden = current === 0;
  nextButton.textContent = current === lastIndex ? (endpointReady ? 'Enviar candidatura' : 'Preparar candidatura') : 'Próxima cena';
  errorBox.hidden = true;
  alternative.hidden = true;
  if (focus) {
    const field = steps[current].querySelector('input:not([type="hidden"]), textarea');
    if (field) field.focus();
  }
}

function validateStep(index) {
  const step = steps[index];
  const num = step.dataset.step;
  const get = (name) => form.elements[name];
  if (num === '1' && !get('maioridade').checked) return 'Só podemos seguir com pessoas maiores de 18 anos. Marque para continuar.';
  if (num === '2' && get('nome').value.trim() === '') return 'Diga como podemos te chamar.';
  if (num === '4' && !form.querySelector('input[name="plataforma"]:checked')) return 'Escolha onde você atua.';
  if (num === '5' && !form.querySelector('input[name="momento"]:checked')) return 'Escolha o momento que mais combina com você.';
  if (num === '7') {
    if (get('whatsapp').value.replace(/\D/g, '').length < 10) return 'Informe um WhatsApp válido, com DDD.';
    if (!get('lgpd').checked) return 'Precisamos do seu consentimento para entrar em contato.';
  }
  return '';
}

function buildMessage(d) {
  const lines = [
    'Olá, equipe Cena Autora!',
    '',
    'Gostaria de conversar sobre a parceria de coprodução.',
    '',
    `Nome artístico: ${d.nome}`,
    `Plataforma: ${d.plataforma}`,
    `Momento: ${d.momento}`,
    `WhatsApp: ${d.whatsapp}`,
  ];
  if (d.instagram) lines.push(`Instagram: ${d.instagram}`);
  lines.push('Confirmo que tenho 18 anos ou mais.');
  lines.push('Concordo com o uso dos meus dados para o contato sobre esta candidatura.');
  if (d.objetivo) lines.push('', 'O que procuro na parceria:', d.objetivo);
  return lines.join('\r\n');
}

function showSuccess(d) {
  form.hidden = true;
  success.hidden = false;
  if (whatsappReady) {
    const text = `Olá! Acabei de enviar minha candidatura no site da Cena Autora. Meu nome artístico é ${d.nome}.`;
    whatsappLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    whatsappLink.hidden = false;
  }
  success.focus();
}

function prepareEmail(message) {
  messageField.value = message;
  emailLink.href = `mailto:${recipient}?subject=${encodeURIComponent('Candidatura — Cena Autora')}&body=${encodeURIComponent(message)}`;
  alternativeStatus.textContent = 'Sua mensagem está preparada. Abra o e-mail abaixo para enviá-la à Cena Autora.';
  alternative.hidden = false;
  emailLink.focus();
}

async function send() {
  const raw = new FormData(form);
  if (raw.get('_gotcha')) return; // campo-armadilha para robôs

  const d = {
    nome: String(raw.get('nome')).trim(),
    instagram: String(raw.get('instagram') || '').trim(),
    plataforma: raw.get('plataforma'),
    momento: raw.get('momento'),
    whatsapp: String(raw.get('whatsapp')).trim(),
    objetivo: String(raw.get('objetivo') || '').trim(),
  };
  const message = buildMessage(d);

  // Sem endpoint configurado: usa o e-mail como alternativa.
  if (!endpointReady) {
    prepareEmail(message);
    return;
  }

  nextButton.disabled = true;
  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome_artistico: d.nome,
        instagram: d.instagram,
        plataforma: d.plataforma,
        momento: d.momento,
        whatsapp: d.whatsapp,
        objetivo: d.objetivo,
        maior_de_18: 'sim',
        consentimento_lgpd: 'sim',
      }),
    });
    if (!response.ok) throw new Error('falha');
    showSuccess(d);
  } catch (e) {
    prepareEmail(message);
    showError('Não conseguimos enviar agora. Tente de novo ou envie a mensagem abaixo por e-mail.');
    nextButton.disabled = false;
  }
}

form.hidden = false;
render(false);

form.addEventListener('input', () => {
  errorBox.hidden = true;
  alternative.hidden = true;
  messageField.value = '';
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(messageField.value);
    alternativeStatus.textContent = 'Mensagem copiada. Envie para cenaautora@gmail.com.';
  } catch (error) {
    messageField.focus();
    messageField.select();
    alternativeStatus.textContent = 'Selecione e copie a mensagem para enviar por e-mail.';
  }
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const problem = validateStep(current);
  if (problem) {
    showError(problem);
    return;
  }
  if (current < lastIndex) {
    current += 1;
    render(true);
    return;
  }
  send();
});

backButton.addEventListener('click', () => {
  if (current > 0) {
    current -= 1;
    render(true);
  }
});

// Enter em opções (rádio/caixa) avança a etapa
form.addEventListener('keydown', (event) => {
  const t = event.target;
  if (event.key === 'Enter' && t instanceof HTMLInputElement && (t.type === 'radio' || t.type === 'checkbox')) {
    event.preventDefault();
    form.requestSubmit();
  }
});
