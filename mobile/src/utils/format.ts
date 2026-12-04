export function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length > 9) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  }
  if (digits.length > 6) {
    return digits.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  }
  if (digits.length > 3) {
    return digits.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  }
  return digits;
}

export function maskDateBR(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length > 4) {
    return digits.replace(/(\d{2})(\d{2})(\d{1,4})/, '$1/$2/$3');
  }
  if (digits.length > 2) {
    return digits.replace(/(\d{2})(\d{1,2})/, '$1/$2');
  }
  return digits;
}

export function dateBRToISO(brDate: string): string {
  const parts = brDate.split('/');
  if (parts.length !== 3 || parts[2].length !== 4) return brDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function formatDateBR(isoDate?: string | null): string {
  if (!isoDate) return '-';
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatTimeBR(isoDateTime?: string | null): string {
  if (!isoDateTime) return '';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateTimeBR(isoDateTime?: string | null): string {
  if (!isoDateTime) return '-';
  return `${formatDateBR(isoDateTime)} às ${formatTimeBR(isoDateTime)}`;
}
