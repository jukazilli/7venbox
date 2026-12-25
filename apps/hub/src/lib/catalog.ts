export interface HubProduct {
  readonly id: 'tic' | 'linka' | 'festi';
  readonly nome: string;
  readonly chamada: string;
  readonly texto: string;
  readonly cor: string;
  readonly destaque: boolean;
  readonly embreve: boolean;
  readonly busca: string;
  readonly url: string | null;
}

export function getHubProducts(ticUrl: string): readonly HubProduct[] {
  return [
    {
      id: 'tic',
      nome: 'Tic',
      chamada: 'Gerencie equipes e tempo',
      texto: 'Horas trabalhadas, dias úteis, prazos, capacidade e escala da equipe.',
      cor: '#2F5BEA',
      destaque: true,
      embreve: false,
      busca: 'horas dias uteis prazo capacidade escala equipe calendario relogio',
      url: ticUrl,
    },
    {
      id: 'linka',
      nome: 'Linka',
      chamada: 'Links e QR Code em um só lugar',
      texto: 'Reúna seus links, gere QR Codes e compartilhe com facilidade.',
      cor: '#12805C',
      destaque: true,
      embreve: true,
      busca: 'link qr code compartilhar',
      url: null,
    },
    {
      id: 'festi',
      nome: 'Festi',
      chamada: 'Organize seus eventos',
      texto: 'Planeje do convite ao grande dia, sem perder nada pelo caminho.',
      cor: '#7446D6',
      destaque: true,
      embreve: true,
      busca: 'evento festa convite convidados',
      url: null,
    },
  ];
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
