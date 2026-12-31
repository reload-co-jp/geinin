// 事務所の公式プロフィールに載っていないが、登録者数の多い芸人本人のチャンネル。手入力。
// 登録者数は scripts/collect-youtube.ts がほかのチャンネルと一緒に取り直す。
// owner は当サイトに登録があれば id（p: / g:）、なければ名前
export type ExtraChannel = { url: string; owner: string }

const channel = (id: string, owner: string): ExtraChannel => ({
  url: `https://www.youtube.com/channel/${id}`,
  owner,
})

export const extraChannels: ExtraChannel[] = [
  channel("UCFo4kqllbcQ4nV83WCyraiw", "p:nakataatsuhiko"),
  channel("UCL6JY2DXJNDOIqCP1CRADng", "p:egashira250"),
  channel("UC642pLj4GXSj-0Ybdx3ytmA", "p:y9923"),
  channel("UC1H5dv45x2aFKk-6JZLSWIQ", "p:soshina"),
  channel("UCNvcNd31bA-XERO6LGy4blw", "g:saraba"),
  channel("UCb_L4wZwHcJBrWcs-OTra-A", "g:saraba"),
  channel("UCbXUEjBdbrn4BEbLSKJuSpw", "p:ishibashitakaaki"),
  channel("UCtubooLn_qgqoWsWS-UWuHw", "p:miyasakohiroyuki"),
  channel("UC1B51m7HSWGpm_qDDgoIeqA", "p:fuwachan"),
  channel("UCEz6Z7EgtSi-rPes-SIKJEg", "g:reiwaroman"),
  channel("UC25Ah0_XF2lOUwWV9VSfl2g", "p:fujimorishingo"),
  channel("UC69LHPVPZ0EVf35eJp_m9cQ", "p:seiya"),
  channel("UCTx_XX35OFPYWxc1qQnXypQ", "p:tamuraatsushi"),
  channel("UCSK4Ikp1v5WPe30pTJVe6Zw", "p:y705"),
]
