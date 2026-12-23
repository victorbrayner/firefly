import { headers } from 'next/headers';

/* Endereço de quem pede, para a API limitar abusos. No Netlify, o primeiro cabeçalho é
   escrito por ele e não dá para forjar. */
export async function studentIpHeader(): Promise<Record<string, string>> {
  const list = await headers();
  const ip =
    list.get('x-nf-client-connection-ip') ?? list.get('x-forwarded-for')?.split(',')[0].trim();
  return ip ? { 'x-student-ip': ip } : {};
}
