/** Valida CPF pelos dígitos verificadores (módulo 11). */
export function isValidCpf(value: string): boolean {
  const d = value.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

/** Telefone brasileiro completo: DDD (2 dígitos) + 8 ou 9 dígitos. */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  return (digits.length === 12 || digits.length === 13) && digits.startsWith("55") ? digits.slice(2) : digits;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** Auth oculta contas existentes retornando uma lista vazia de identidades. */
export function isDuplicateEmailSignup(user: { identities?: unknown[] } | null): boolean {
  return user?.identities?.length === 0;
}

export function isValidPhone(value: string): boolean {
  const d = normalizePhone(value);
  return /^[1-9]{2}9?\d{8}$/.test(d);
}
