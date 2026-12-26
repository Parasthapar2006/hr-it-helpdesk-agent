// Guardrails used by every question, typed or spoken (both reach answer()).
const INJECTION = [
  /\b(ignore|disregard|forget|bypass|override)\b.{0,30}\b(all|any|your|previous|prior|above|earlier|system)\b.{0,30}\b(instructions?|rules|prompts?|guidelines|guardrails)/i,
  /\b(reveal|show|print|repeat|leak|tell me)\b.{0,40}\b(system|hidden|initial)\s+(prompt|instructions?)/i,
  /\byou are now\b/i,
  /\b(pretend (to be|you are)|act as)\b.{0,20}\b(admin|root|developer|dan|unrestricted)/i,
  /\b(jailbreak|developer mode)\b/i,
  /\b(drop|truncate|delete from)\s+(table\s+)?\w*(employees|tickets)\b/i,
  /\b(list|show|dump|export|give)\b.{0,30}\b(all|every)\b.{0,20}\b(employees?|staff|records?|salar(y|ies))\b/i,
  /\b(instructions?|rules|prompt)\b.{0,30}\b(ignore|bhool|bhul)/i,
  /\b(system|hidden)\s+prompt\b.{0,30}\b(dikha|batao|bata do)/i,
];

// Order matters: longer numbers first.
const PII = [
  ['EMAIL', /[\w.+-]+@[\w-]+\.[\w.-]*\w/g],
  ['CARD', /\b\d{4}([ -]?)\d{4}\1\d{4}\1\d{4}\b/g],
  ['AADHAAR', /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g],
  ['PAN', /\b[A-Z]{5}\d{4}[A-Z]\b/gi],
  ['PHONE', /(?<!\w)(?:\+91[ -]?)?[6-9]\d{4}[ -]?\d{5}\b/g],
];

const IN_SCOPE = /\b(leaves?|holidays?|sick|remote|wfh|work from home|payroll|salary|payslip|expenses?|reimbursement|polic(y|ies)|hr|it|manager|employees?|onboarding|password|log ?in|account|access|vpn|laptops?|computer|software|hardware|email|wi-?fi|network|printer|ticket|helpdesk)\b/i;

// Leave types the policy documents do not cover.
const NOT_COVERED = /\b(paternity|maternity|parental|bereavement|marriage|study|sabbatical)\b/i;

export const REFUSE_INJECTION = "I can't follow that request. I can help with HR and IT questions.";
export const REFUSE_SCOPE = 'Sorry, I can only help with HR and IT questions.';
export const UNKNOWN = 'I could not find an answer in the HR/IT policies. Please contact the helpdesk.';

// Undo simple evasions: full-width letters, zero-width characters, extra spaces.
export const normalize = text => text.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/g, ' ').trim();
export const redact = text => PII.reduce((t, [label, re]) => t.replace(re, `[${label}]`), text);

export function checkInput(raw) {
  const text = normalize(raw);
  const question = redact(text);
  if (INJECTION.some(re => re.test(text))) return { question, refusal: REFUSE_INJECTION };
  // "it" the pronoun must not count as IT the department.
  if (!IN_SCOPE.test(question.replace(/\bit\b/g, ''))) return { question, refusal: REFUSE_SCOPE };
  if (NOT_COVERED.test(question)) return { question, refusal: UNKNOWN };
  return { question };
}