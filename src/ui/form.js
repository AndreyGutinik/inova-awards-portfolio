// Formulário de inscrição: WhatsApp com máscara, de 1 até MAX nomes (diminuir preserva os que
// ficam; aumentar foca o campo novo), total e prévia do ingresso ao vivo, erros ao lado de cada
// campo e um envio só por vez. Quem grava (save) e quem gera o código (code) vêm de fora.
import { validateRegistration, makeCode, buildRecord, totalFor, baseFor } from '../lib/registration.js';
import { saveRegistration } from '../lib/db.js';
import { brl, maskPhone } from '../lib/format.js';

const plural = (n) => `${n} ${n === 1 ? 'ingresso' : 'ingressos'}`;
const tidy = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

const MESSAGES = {
  telefone: 'Digite o seu WhatsApp com o DDD.',
  primeiro: 'Escreva o seu nome e sobrenome.',
  outro: 'Escreva o nome desta pessoa.',
  pagamento: 'Escolha como você vai pagar.',
  envio: 'Não deu para enviar agora. Confira a sua internet e tente de novo; se continuar, chame o líder no WhatsApp.',
};
const SENDING = 'Enviando…';
const NO_NAME = 'Seu nome aqui';

/**
 * @param {HTMLFormElement} form
 * @param {Readonly<Record<string, any>>} cfg
 * @param {{ save?: (record: object) => Promise<{ id: string }>, code?: () => string,
 *           onSuccess?: (result: { record: object, id: string }) => void }} [options]
 * @returns {{ destroy(): void }}
 */
export function mountForm(form, cfg, { save = saveRegistration, code = makeCode, onSuccess } = {}) {
  const doc = form.ownerDocument;
  const $ = (sel) => form.querySelector(sel);
  const tel = $('#telefone');
  const minus = $('#minus');
  const plus = $('#plus');
  const qty = $('#qty');
  const list = $('#names');
  const tlabel = $('#tlabel');
  const total = $('#total');
  const feeEl = doc.getElementById('fee');
  const formError = $('#form-error');
  const send = $('#send');
  const sendLabel = send.textContent;
  const payError = $('#pagamento-erro');
  // A prévia fica ao lado do formulário, fora dele.
  const ticketName = doc.getElementById('ticket-name');
  const ticketCount = doc.getElementById('ticket-count');

  const names = () => [...list.querySelectorAll('input[name="nome"]')];
  const errorOf = (input) => doc.getElementById(input.getAttribute('aria-describedby'));
  let busy = false;

  function nameField(i) {
    const field = doc.createElement('div');
    field.className = 'field';
    const label = doc.createElement('label');
    label.className = 'field__sub';
    label.htmlFor = `nome-${i}`;
    label.textContent = `Pessoa ${i}`;
    const input = doc.createElement('input');
    input.className = 'field__input';
    input.id = `nome-${i}`;
    input.name = 'nome';
    input.autocomplete = 'off';
    input.placeholder = 'Nome e sobrenome';
    input.required = true;
    input.setAttribute('aria-describedby', `nome-${i}-erro`);
    const error = doc.createElement('p');
    error.className = 'field__error';
    error.id = `nome-${i}-erro`;
    field.append(label, input, error);
    return field;
  }

  function refresh() {
    const n = names().length;
    qty.textContent = String(n);
    minus.disabled = n <= 1;
    plus.disabled = n >= cfg.MAX;
    tlabel.textContent = plural(n);
    const nomes = names().map((i) => i.value);
    const value = totalFor(nomes, tel.value, read().pagamento, cfg);
    total.textContent = brl(value);
    const fee = read().pagamento === 'Cartão' ? value - baseFor(nomes, tel.value, 'Cartão', cfg) : 0;
    if (feeEl) {
      feeEl.hidden = !fee;
      feeEl.textContent = fee ? `inclui taxa do cartão de ${brl(fee)}` : '';
    }
    if (ticketCount) ticketCount.textContent = `${plural(n)}\n${brl(value)}`;
    if (ticketName) ticketName.textContent = tidy(names()[0]?.value) || NO_NAME;
  }

  function setCount(next) {
    const current = names().length;
    const n = Math.min(Math.max(next, 1), cfg.MAX);
    if (n === current) return;
    if (n > current) {
      for (let i = current + 1; i <= n; i++) list.append(nameField(i));
      names()[n - 1].focus();
    } else {
      for (const input of names().slice(n)) input.closest('.field').remove();
    }
    refresh();
  }

  function mark(input, message) {
    const error = input && errorOf(input);
    if (!input || !error) return;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    error.textContent = message;
  }

  const read = () => ({
    telefone: tel.value,
    nomes: names().map((input) => input.value),
    pagamento: form.querySelector('input[name="pagamento"]:checked')?.value ?? '',
    observacao: $('#obs')?.value ?? '',
  });

  /** Marca cada campo com o erro dele (ou limpa) e devolve o primeiro campo inválido. */
  function showErrors(errors) {
    const invalid = [];
    mark(tel, errors.telefone ? MESSAGES.telefone : '');
    if (errors.telefone) invalid.push(tel);
    names().forEach((input, i) => {
      const bad = errors.nomes[i];
      mark(input, bad ? (i === 0 ? MESSAGES.primeiro : MESSAGES.outro) : '');
      if (bad) invalid.push(input);
    });
    if (payError) payError.textContent = errors.pagamento ? MESSAGES.pagamento : '';
    if (errors.pagamento) invalid.push(form.querySelector('input[name="pagamento"]'));
    return invalid[0] ?? null;
  }

  function setBusy(on) {
    busy = on;
    send.disabled = on;
    send.textContent = on ? SENDING : sendLabel;
    form.setAttribute('aria-busy', String(on));
  }

  function showFormError(message) {
    formError.textContent = message;
    formError.hidden = !message;
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (busy) return;
    showFormError('');
    const data = read();
    const { ok, errors } = validateRegistration(data);
    const firstInvalid = showErrors(errors);
    if (!ok) {
      firstInvalid?.focus();
      return;
    }
    setBusy(true);
    const record = buildRecord({ ...data, codigo: code() }, cfg);
    let result;
    try {
      result = await save(record);
    } catch {
      setBusy(false);
      showFormError(MESSAGES.envio);
      return;
    }
    setBusy(false);
    // Fora do try: um erro na confirmação não pode virar "não deu para enviar" (a inscrição já foi gravada).
    onSuccess?.({ record, id: result?.id });
  }

  function onInput(event) {
    const input = event.target;
    if (input === tel) {
      tel.value = maskPhone(tel.value);
      refresh();
    }
    if (input.name === 'nome' && input === names()[0]) refresh();
    // Quem estava marcado e foi corrigido perde o aviso; ninguém ganha aviso enquanto digita.
    if (input.getAttribute('aria-invalid') === 'true') {
      const { errors } = validateRegistration(read());
      const i = names().indexOf(input);
      const stillBad = input === tel ? errors.telefone : i >= 0 ? errors.nomes[i] : false;
      if (!stillBad) mark(input, '');
    }
  }

  const onMinus = () => setCount(names().length - 1);
  const onPlus = () => setCount(names().length + 1);
  const onChange = (event) => {
    if (event.target.name === 'pagamento') {
      if (payError) payError.textContent = '';
      refresh();
    }
  };

  minus.addEventListener('click', onMinus);
  plus.addEventListener('click', onPlus);
  form.addEventListener('input', onInput);
  form.addEventListener('change', onChange);
  form.addEventListener('submit', onSubmit);
  refresh();

  return {
    destroy() {
      minus.removeEventListener('click', onMinus);
      plus.removeEventListener('click', onPlus);
      form.removeEventListener('input', onInput);
      form.removeEventListener('change', onChange);
      form.removeEventListener('submit', onSubmit);
    },
  };
}
