# 芸人データベース

お笑い芸人の師弟・同期・コンビ変遷・共演・賞レースの関係をネットワークグラフでたどるデータベース。

https://geinin.reload.co.jp

## 技術スタック

- **Next.js** 16（App Router / Static Export）
- **React** 19 / **TypeScript**
- **Cytoscape.js** - 関係グラフの描画
- **Vitest** + Testing Library - テスト
- **ESLint** / **Prettier**

## 開発

```bash
pnpm install
pnpm dev
```

| コマンド         | 説明                                 |
| ---------------- | ------------------------------------ |
| `pnpm dev`       | 開発サーバーを起動                   |
| `pnpm build`     | 静的サイトをビルド（`/out` に出力）  |
| `pnpm test`      | テスト（データの参照切れ検出を含む） |
| `pnpm lint`      | ESLint を実行                        |
| `pnpm format`    | Prettier でコードをフォーマット      |
| `pnpm typecheck` | TypeScript の型チェック              |

## 主なページ

- `/graph/` 関係グラフ / `/search/` 検索
- `/people/<id>/`・`/groups/<id>/` 芸人・コンビ詳細
- `/list/`（五十音）・`/agencies/`（事務所）・`/doki/`（デビュー年）・`/geireki/`（芸歴）・`/nsc/`（NSCの期）・`/age/`（年齢）・`/birthday/`（誕生日）・`/shumi/`（趣味・特技）・`/gei/`（芸の種類）・`/blood/`（血液型）・`/trio/`（トリオ）・`/from/`（出身地）
- `/from/<県>/summary/`・`/age/<年>/summary/` 出身地・生まれ年ごとの賞レース成績の統計、最高成績、ニュースのまとめ
- `/races/`・`/finals/`・`/m1/<年>/`・`/ranking/` 賞レース
- `/shitei/` 師弟関係 / `/programs/` 番組・`/programs/latest/` 最新の番組の出演芸人 / `/schedule/`・`/venues/` 劇場・ライブの出演予定 / `/tokushu/` 特集

## ディレクトリ構成

```
.
├── app/         # ページ（ルートごと）
├── components/  # UI コンポーネント（graph/ はグラフ表示）
├── lib/         # データ統合・グラフ組み立て・メタ情報など
├── data/        # 手入力データ（db.ts）と収集データ（*.json, news/）
├── scripts/     # 公式サイト・Wikipedia などからの収集スクリプト
└── public/      # 宣材写真（images/photos/）など
```

## デプロイ

- main への push と毎日 6:00 JST に GitHub Actions（`.github/workflows/deploy.yml`）で GitHub Pages へデプロイ
  - 定期実行では劇場・ライブの出演予定（`scripts/collect-lives.ts`）と番組の出演者（`scripts/collect-tv.ts`）を取り直してからビルド
- push 時に ESLint / Prettier チェック（`.github/workflows/lint.yml`）

## ライセンス

ISC

## データの追加・更新

- 手入力データ: `data/db.ts`（師弟・共演・賞レースなど。出典と照合したら `last_verified_at` / `checked_at` に日付を入れる）
- 吉本興業 公式プロフィール: `node scripts/import-yoshimoto.mjs` で未取得分を取得（`--all` で全件再取得、1秒1リクエスト、約2時間）。結果は `data/yoshimoto.json`
  - 取り込むのは芸名・読み・結成年月・メンバー・生年月日・出身/入門（NSC期・師匠）の事実項目のみ
  - 手入力データとは名前で統合し、空欄だけを補う（`lib/yoshimoto.ts`）
  - 公式サイトは 2026年12月にリニューアルされ（URL が `/talent/<id>` に変更）、このスクリプトの解析は旧サイト向け
- 吉本興業 公式プロフィール（リニューアル後）の宣材写真と詳細プロフィール: `node scripts/collect-yoshimoto-profiles.mjs`（`--all` で全件再取得、`--id=26,27` で指定分、1秒1リクエスト、約40分）。要 cwebp
  - 詳細項目（身長・体重・血液型・出身地・趣味・特技・関連リンク、グループページのメンバー欄）は `data/yoshimoto.json` の `profile` に保存する。経歴・代表作の文章は転載しない
  - 既存の名前・読み・生年月日・出身/入門などは空欄のときだけ補う
  - 宣材写真は長辺 400px の WebP にして `public/images/photos/yoshimoto-<id>.webp` に保存する。元画像の URL（`profile.photo_src`）が変わったときだけ取り直す
  - 詳細ページでは身長・体重・血液型・趣味・特技・市区町村までの出身地をプロフィール欄に、関連リンクを「公式プロフィール掲載のリンク」に出す（`lib/db.ts` の `nodeInfo`）。出身地の都道府県が未登録なら公式の出身地から補う
- その他事務所（松竹芸能・ワタナベ・太田プロ・人力舎・SMA・グレープ・タイタン・マセキ・浅井企画・プライム・サンミュージック・ホリプロコム・ケイダッシュステージ）の公式サイト: `node scripts/import-agencies.mjs [事務所id...]`（`--all` で全件再取得、事務所ごとに1秒1リクエスト、約4分）。結果は `data/agencies.json`
  - 取り込むのは芸名・読み・メンバー名のみ。吉本統合後のデータと名前で統合する（`lib/agencies.ts`）
  - 芸人の id はメンバーの並び順から決まる。`--all` で取り直したときに公式のメンバー欄から外れた人は、消さずに `left`（脱退日。不明なら `true`）を付けて元メンバーにする。改名なら `left` の人と新しい人を1人にまとめ、旧名を `aliases` に入れる
  - 俳優・スポーツ選手など芸人ではない所属者は `data/not-comedians.json`（事務所・公式ページの URL・名前・職業）に登録する。URL で照合し、取り込みの対象から外す。登録済みの人を外すときは、`data/agencies.json` の該当する人も消す
- Wikipedia 日本語版の基礎情報（Infobox）: `npx tsx scripts/collect-wiki-profiles.ts [--limit 件数]` で未調査の芸人・グループを調べる（50件ずつ、2秒1リクエスト）。結果は `data/wiki-profiles.json`
  - 取り込むのは生年月日・没年月日・養成所と期・師匠（リンク先の記事名）・結成年・解散年のみ。本文は転載しない
  - 公式プロフィール等で埋まっていない項目だけを補い、師匠欄から師弟関係（確度 medium）を足す（`lib/wiki-profiles.ts`）
- 芸の種類（漫才・コント・モノマネ・歌ネタなど）: `npx tsx scripts/collect-gei.ts` で、`data/wiki-profiles.json` に記事のある芸人・グループの Wikipedia を取り直す（50件ずつ。レート制限があると20分以上かかる）。結果は `data/gei-wiki.json`
  - 取り込むのは基礎情報の芸風・ネタ作成者の欄と、記事冒頭の肩書き（「漫才師」など）の語のみ。本文は転載しない
  - 根拠を自動で拾えない芸人は `data/gei.ts` の `manualGei` に出典付きで足し、誤って付いた種類は `excludedGei` で外す
- 写真がない・リンク切れの芸人とグループの写真: `npx tsx scripts/collect-commons-photos.ts` で、Wikipedia の記事がある人の代表画像を Wikimedia Commons から補う（1秒1リクエスト、約2分）。要 cwebp。結果は `data/commons-photos.json`
  - 自由に使えるライセンスの写真だけを取り込み、詳細ページに作者・ライセンスを出す。事務所の公式の写真があればそちらを優先する（`lib/fallback-photos.ts`）
  - 新しく取れた写真は本人が写っているかを目で確かめる。別人・集合写真などはスクリプトの `EXCLUDED` に足し、`data/commons-photos.json` と画像を消す
  - それでも写真がない人は、日本タレント名鑑（VIPタイムズ社）から補う: `npx tsx scripts/collect-vip-photos.ts list` で名鑑の一覧を `tmp/vip-list.json` に集め（途中で止めても続きから再開）、`npx tsx scripts/collect-vip-photos.ts photos` で写真を保存する。結果は `data/vip-photos.json`
    - 名鑑の写真は無断転載が禁じられている。VIPタイムズ社の許諾の範囲で使う
    - 名前と生年月日が一致した人か、ジャンルがお笑い・演芸で同名がいない人・組だけに付ける（`lib/vip-photos.ts`）
  - 補えないリンク切れ（吉本の旧プロフィールサイトの画像）は、写真なしとして表示する
- テレビ番組の放送局・放送期間・司会者など: `npx tsx scripts/collect-program-info.ts` で、2組以上が出演する番組の Wikipedia の記事を調べる（50件ずつ。`--all` で全件を取り直す）。結果は `data/program-info.json`
  - 取り込むのは記事の基礎情報（Infobox）にある局・ジャンル・放送期間・放送時間・回数・司会・出演者・ナレーター・前後の番組のみ。本文は転載しない
  - 別の番組の記事へ転送される番組名（「オールスター後夜祭」→「オールスター感謝祭」など）は採らない（`lib/program-info.ts` の `isSameProgram`）
  - `data/programs.json` の番組名は、同じ記事の番組と、全角・半角や空白だけが違う番組をビルド時に1つにまとめる（`programAliases`）。まとめる前の番組ページの URL は移転先を示すページになる
- 「アメトーーク！」の放送回: `npx tsx scripts/collect-ametalk.ts` で WEBザテレビジョンの放送内容一覧から新しい回を足す（`--all` で全件、1秒1リクエスト、約1分）。結果は `data/ametalk.json`
  - 取り込むのは題名・放送日・出演者名・URL のみ。番組内容の文章は保存しない
  - 趣味・特技のページで載せている理由に使う。どの回をどの種類に当てるかは `app/shumi/reasons.ts` の `THEMES` で指定する
- 最新の番組の出演者（`/programs/latest/`）: `npx tsx scripts/collect-tv.ts` で `data/tv-programs.ts` に登録した番組の放送回を WEBザテレビジョンから取り直す（1秒1リクエスト、約1分半）。結果は `data/tv.json`
  - 取り込むのは題名・放送日・局・出演者名・URL のみ。番組内容の文章は保存しない。直近4週間とこれからの放送だけを残し、ページには直近14日とこれからの放送を出す
  - 番組を足すときは、`https://thetv.jp/program/<id>/plot/` に放送日と出演者が載り続けていることを確かめて id を登録する。シーズンごとに id が変わる番組は、新しい id に直す
  - 出演者は名前で照合する。登録のない人と、同じ名前の登録が複数あって1人に決まらない人は、リンクなしの「そのほかの出演者」に入る。同名の別人（アイドルなど）にリンクしていたら `app/programs/latest/model.ts` の `NOT_THEM` に足す
- 賞レースの準決勝進出者（M-1 の2001〜2010年、キングオブコント、R-1）: `npx tsx scripts/collect-semifinals.ts <ディレクトリ>` で、ブラウザで保存したお笑いナタリーの大会ページ（`king-of-conte-2027.html` など）から名前だけを読み取る。結果は `data/semifinals.json`
  - ナタリーは自動取得に人間確認を求めるため、スクリプトからは取得しない
  - 公式サイトの名簿と照合して見つかった掲載漏れはスクリプトの `FIXES`、名前で引けない改名・表記ゆれは `lib/semifinals.ts` の `SEMIFINAL_ALIASES` で補う
- 特集記事・番組・組のページに名前が出ていたのに登録がなかった芸人・組は `data/mentioned.json` に登録する（形は `data/semifinal-entrants.json` と同じ。統合は `lib/semifinals.ts` の `mergeEntrants`）
  - Wikipedia で名前とよみ・所属を確かめられた人だけを載せる。足す前に、改名後の芸名や「天野」のような短い名前で登録済みでないかを生年月日でも照合し、登録済みなら `data/updates.json` の `aliases` に名前を足す
  - 登録済みの組にメンバーを足すときは、Wikipedia からの補完だけで付いているメンバーも `members` に書く（公式プロフィールなどで所属が付いている人は、二重になるので書かない）。Wikipedia のメンバー欄からの補完は、メンバーが1人もいない組だけが対象のため
- 解散・脱退・訃報・契約終了など、報道や事務所の発表で確かめた変更は `data/updates.json` に登録する（`lib/updates.ts`）。芸人・組の id ごとに、取り込み結果へ項目単位で上書きする。`history` は詳細ページの更新履歴に出る
  - 旧コンビ名は `aliases` に足すと、その名前での M-1 予選の記録も今の組につながる
  - Wikipedia から補った解散年より後に M-1 へ出ている組は、一時解散や同名の別の組とみて解散年を採らない（`lib/m1.ts` の `dropStaleDissolutions`）
- 関連ニュース（Google News RSS）: `npx tsx scripts/collect-news.ts [--all] [--limit 件数]` で差分を取得（1秒1リクエスト）。結果は `data/news/<シャード>.json`
  - ノードごとに前回の取得日以降の記事だけを検索し、未保存の記事だけを足す。取り直す間隔は、本人の最新記事が30日以内なら7日、180日以内なら14日、それ以外は30日（`lib/news.ts` の `refreshDaysOf`）。`--all` で間隔に関係なく全件を確認する
  - 今回見つかった本人の記事だけを `tmp/news-diff-<日時>.tsv`（日付・ノードID・見出し・提供元、Git 管理外）に書き出し、解散・改名などの見出しはログにも出す。`data/updates.json` の更新にはこれを見ればよく、`data/news/` を読む必要はない
  - Claude Code では `/collect-news` で、取得から変更の確認・登録までを行える（`.claude/skills/collect-news/`）
- 歌・演技・容姿・絵のカテゴリ別まとめ（`/tokushu/uta-uma/`・`engiha/`・`ikemen/`・`bijin/`・`e-uma/`）: `app/tokushu/talents/data.ts` に手入力する。大会の優勝・映画賞・公表されたランキングなど、第三者の評価を出典で確かめられる人だけを載せる
- 参照切れや出典IDの誤りは `pnpm test` で検出される

## グラフの組み立て

- 同期は「養成所の期」ノード（`t:`）、賞レースは「開催（大会×年）」ノード（`x:`）を中継点に置き、出場者をまとめてつなぐ（`lib/graph.ts`）
  - 開催ノードを選ぶと、サイドパネルに決勝出場者が順位付きで並ぶ
  - 決勝出場同士を直接つなぐと1年だけで40本超の線になるため、開催ノードを中継点にして辺数を抑える（`lib/graph.test.ts` で検証）

## 成績・メディア露出のグラフ

- 数値は `lib/charts.ts`、描画（SVG、クライアントの JS なし）は `components/charts.tsx`
- 詳細ページ: 賞レースの到達段階（折れ線、2年以上の記録がある大会）、年別のテレビ出演番組数（棒）、月別の関連ニュース件数（棒）
  - 出演番組数は `data/programs.json` の注記に放送時期がある番組だけを数える
  - ニュースは芸人ごとに保存件数の打ち切りがあるため、もれなく保存できている月が3か月以上ある芸人にだけ出す。記事の多い芸人ほど期間が短く出にくいが、取得を続けると増える
- まとめページ（`/from/<県>/summary/`・`/age/<年>/summary/`）: 決勝進出のべ回数（年別・大会別）、M-1 の最高到達段階、テレビ出演番組数の推移

## 検索向けの設定（SEO）

- 芸人・コンビ詳細ページの title / description は `lib/meta.ts` で登録データから組み立てる
  - title: 「名前（コンビ名 or メンバー名）のプロフィール｜分かること」。分かることは年齢・相方・同期・師匠・弟子・賞レース成績（決勝が無ければ M-1 戦績）・所属事務所・芸歴のうち、登録されている項目だけを最大4つ
  - description: 所属・相方・生年月日・養成所・デビュー年・師弟（確度高のみ）・賞レース成績の順に、ある項目だけで文にする。定型文で水増ししない
- noindex は芸人・コンビとのつながりが1つも無いページだけ（`isNoindex`）。情報の少ないページ（`isThin`）は検索には残し、サイトマップと事務所一覧からだけ外す
- 番組ページ（`/programs/<slug>/`）は、放送局・放送期間・司会・放送時期ごとの枠、年別の出演組数、賞レースの決勝に進んだ出演芸人、最近の放送回を、材料のある番組にだけ出す（`app/programs/[slug]/sections.tsx`）。noindex は、出演が2組だけで番組の事実（`hasSubstance`）もそろわない番組だけ。`/programs/` の一覧とサイトマップには noindex 以外の番組をすべて載せる
- 関連ニュースは見出しに名前があり、名前が5文字以上か、関係者名・お笑いの語を含む記事だけ出す（`relevantNews`）
- 事務所ページ（`/agencies/<id>/`）の説明は `data/agency-profiles.ts` に出典付きで書く。出典で確かめられない事務所には書かない。検索に出すのは2組以上（コンビ・グループと、ピンの芸人をそれぞれ1組と数える）が所属する事務所で、1組以下は noindex（`agencyIndexable`）
- NSC の期ごとの一覧は `/nsc/<校舎>/<期>/`（`app/nsc/shared.ts`）。公式プロフィール・Wikipedia に期の記載がある芸人だけを載せ、デビュー年が同じだけの芸人（`/doki/<年>/`）とは分ける。3人未満の期は noindex
- 賞レースのランキングは `/ranking/` と `/ranking/<種類>/`（`app/ranking/shared.ts`）。登録済みの決勝結果だけを数え、同じ値は同順位（1・2・2・4位）。集計条件と大会ごとの対象年をページに出す
  - 準決勝進出回数（`/ranking/semifinals/`、決勝未進出の `/ranking/semifinals-no-final/`、大会別の `/ranking/semifinals-m1/`・`-kok/`・`-r1/`）は、全年の進出者がそろう M-1・キングオブコント・R-1 だけを数える。当サイトに登録のない出場者もリンクなしの名前で載せる
- 出身地・生まれ年ごとのまとめ（`…/summary/`）は `lib/race-stats.ts` で集計する。出場回数は組単位（同じコンビの2人が該当しても1回）、人数は芸人単位。ニュースはトップの絞り込みに加え、一般語と紛れる短い名前には相方・コンビ名などの根拠を求める（`isAbout`）。決勝進出者のいない県・年は noindex
- 準決勝の記録の記事は `/tokushu/m1-semifinals/`・`/tokushu/kok-semifinals/`（`app/tokushu/[slug]/`）。本文の数字と名前はすべて登録データから組み立てるので、結果を足せば更新される。連続記録は開催のあった回で数え、開催のない年は途切れとみなさない
- 準決勝に進んだが事務所公式・M-1 公式に載っていない芸人は `data/semifinal-entrants.json` に登録する。Wikipedia に記事のある組・芸人の生年月日や結成年は `data/wiki-profiles.json` で補い、記事のない組・芸人は芸人名鑑などの出典を `sources` に足してこのファイルに直接書く。放送作家・アナウンサーなど芸人以外の出場者は登録しない。既に登録のある人の旧芸名・表記ゆれは `lib/semifinals.ts` の `SEMIFINAL_ALIASES` で対応させる
- M-1 の準々決勝以上に進んだのに所属事務所の公式に載っていない組も `data/semifinal-entrants.json` に登録する（id は `m1-<コンビ番号>`）。解散年が分からなくても、2024年以降の出場がなければメンバーは元メンバーとして扱う
- 決勝未進出の実力者の記事は `/tokushu/no-finals/`（`app/tokushu/no-finals/`）。M-1・キングオブコント・R-1 が対象で、メンバーが別の名義（個人や前のコンビ）で決勝に進んでいる組は本編から外し、別枠で紹介する
- 解散せずに続いた組から離れたメンバーは `data/departures.json` に登録する（`lib/departures.ts`）。`/tokushu/dattai/`（`app/tokushu/dattai/`）の元データで、`person`（芸人 id）があれば元メンバーの在籍情報と脱退日にも反映する。芸人個人の決勝進出回数などは、在籍していた年の成績だけを数える
- 調査記事（`/tokushu/race-units/` 賞レースのユニット、`/tokushu/units/` 芸人のユニット（売り出し・アイドル・番組発・公演）、`/tokushu/business/` 飲食店・ブランド・会社、`/tokushu/fushoji/` 不祥事）は、各ディレクトリの `data.ts` に1件ずつ出典付きで書き、`app/tokushu/feature-page.tsx` で表示する。一覧は `app/tokushu/features.ts`
  - ユニットの個別ページ `/tokushu/units/<slug>/` は `app/tokushu/units/list.ts` から作る。経緯・年表・作品まで書ける材料がそろったユニットだけを載せ、足りないものは `units/data.ts` の一覧に概要だけを書く
  - 飲食店の個別ページ `/tokushu/business/<slug>/` は `app/tokushu/business/shops.ts` から作る。一覧の「飲食店」「閉店した店」も同じデータから出すので、店はここに足す。閉店したら `closed: true` を付ける。営業時間・住所などの基本情報は、出典で確認できた項目だけを書く
  - 店の営業状況や捜査・裁判の状況は変わるので、続報があれば `data.ts` を直す。不祥事の記事は、事務所の処分か公的な手続きを報道で確認できたものだけを載せ、手続きの段階（書類送検・不起訴・控訴中など）を必ず書く。個人・組の詳細ページからはリンクしない
- おもしろ荘2027の出演者と優勝予想の記事は `/tokushu/omoshiroso-2027/`（`app/tokushu/omoshiroso-2027/`）。出演者・予想・歴代の上位は `data.ts` に手入力し、賞レースの成績と所属は登録データから出す。放送後に結果を `data/db.ts` へ登録したら、記事も結果に合わせて直す
- 改名した芸人の記事は `/tokushu/kaimei/`（`app/tokushu/kaimei/`）。`data.ts` に「旧名 → 新名」と時期・理由を1件ずつ出典付きで手入力する。Google News の配信日は古い記事の再配信で実際とずれることがあるので、日付は記事本文で確かめる
- YouTubeで活躍する芸人の記事は `/tokushu/youtube/`（`app/tokushu/youtube/`）。開設の経緯・企画・節目を `data.ts` に出典付きで手入力する。現在の登録者数は `data/youtube.json` から出すので本文に書き込まず、過去の人数には時点を添える。順位は `/ranking/youtube/` に任せる
- 芸人のラジオ番組の記事は `/tokushu/radio/`（`app/tokushu/radio/`）。`data.ts` に放送枠と出演者を手入力する。改編期（4月・10月）と番組の終了時に、radiko の番組表（`https://radiko.jp/v3/program/station/date/<日付>/<局id>.xml`）と見比べて直し、題名と本文の時点も更新する
- 芸人の曲・映画・ドラマの記事は `/tokushu/songs/`・`/tokushu/movies/`・`/tokushu/dramas/`。作品は `app/tokushu/works/data.ts` に手入力し、題名・日付・役名・順位・受賞の事実だけを出典（Wikipedia の記事名、報道の URL）とともに載せる。登録のある芸人は id で書くと、その芸人・組の詳細ページにも記事へのリンクが出る
- 誕生日別の一覧は `/birthday/` と `/birthday/<月>-<日>/`（`app/birthday/`）。対象は `/age/` と同じ生年月日の分かる芸人で、「今日」はビルド日（毎日のデプロイで更新）
- 趣味・特技別の一覧は `/shumi/` と `/shumi/<種類>/`（`app/shumi/`）。`data/yoshimoto.json` の公式プロフィールの趣味・特技を `model.ts` の `DEFS` の語で分類するので、対象は吉本興業のみ。スポーツは「観戦」「応援」を別の節に分ける。別の意味の語を拾ったら `except` に足す
- 芸の種類別の一覧は `/gei/` と `/gei/<種類>/`（`app/gei/`）。種類と拾う語は `lib/gei-tags.ts` の `GEI_TAGS`、付け方は `lib/gei.ts`。1組にいくつでも付き、根拠を詳細ページに出す
  - 根拠は Wikipedia の記載のほか、演じる芸が決まっている賞レースの記録（M-1 の3回戦以上と THE SECOND → 漫才、キングオブコント → コント、ダブルインパクト → 両方、R-1 → ピンネタ、歌ネタ王決定戦などの小さな賞レースの優勝）と、吉本興業の公式プロフィールの特技・区分
  - 芸人の詳細ページには、いま所属している組の種類も合わせて出す。一覧には、組として付いた種類は組だけを載せる
- M-1 のラストイヤーの記事は `/tokushu/m1-last-year/`（`app/tokushu/m1-last-year/`）。結成年は `data/m1-formation.json`（M-1 公式の登録）を優先し、結成年＋15年をラストイヤーとする。翌年の出場資格は発表まで「見込み」と書き、発表されたら `page.tsx` の表記を直す。次の大会が終わったら `model.ts` の `NEXT` を進める
- 芸人の身長ランキングは `/tokushu/height/`（`app/tokushu/height/`）。`data/yoshimoto.json` の公式プロフィールの身長だけを使うので、対象は吉本興業のみ。コンビの身長差は、現メンバー2人とも身長が載っている組で計算する。身長の載る芸人の詳細ページには、順位を添えた記事へのリンクが出る
- 芸人の YouTube 登録者数ランキングは `/ranking/youtube/`（`app/ranking/youtube/`）。元データは `data/youtube.json` で、`npx tsx scripts/collect-youtube.ts --channels` で登録者数だけを取り直せる（約20分。1件も読み取れないときは、YouTube のページの作りが変わったとみて上書きせずに止まる）
  - 事務所の公式プロフィールに載っていない本人のチャンネルは `data/youtube-extra.ts` に手入力する。番組・企業など本人のものでないチャンネルは `model.ts` の `NOT_OWN` で除く
- トリオ芸人の一覧は `/trio/`（`app/trio/`）。解散しておらず、現在のメンバーが3人の `trio` だけを載せる
- 血液型別の一覧は `/blood/` と `/blood/<型>/`（`app/blood/`）。`data/yoshimoto.json` の公式プロフィールの血液型だけを使うので、対象は吉本興業のみ
- 芸歴別の早見表は `/geireki/`（`app/geireki/`）。デビューした年を1年目と数える。芸歴ごとの個別ページは `/doki/<年>/` と中身が重なるので作らず、`/doki/<年>/` の title に「芸歴◯年目」を入れて案内する
- コンビの年齢差の記事は `/tokushu/age-gap/`（`app/tokushu/age-gap/`）。2人の生年月日が年月日まで分かる活動中のコンビが対象。明らかに誤った生年は除く
- R-1グランプリ2027の記事は `/tokushu/r1-2027/`（`app/tokushu/r1-2027/`）。日程と決勝進出者は `data.ts` に手入力し、優勝候補と歴代の成績は登録データから出す。準々決勝以降の日程、決勝進出者、結果が発表されたら直す
- M-1 の歴代審査員の記事は `/tokushu/m1-judges/`（`app/tokushu/m1-judges/`）。審査員は `data.ts` に年ごとに手入力し、担当回数と出場時の成績は集計する。次の大会の審査員が発表されたら `data.ts` に足し、`page.tsx` の「前年からの続投」の一文と人数の説明を直す
- 小さな賞レース（番組内の企画・芸人が仕掛けた大会・単発や若手の大会）は `data/small-races.ts` に、記事の説明文は `data/small-race-details.ts` に手入力する。特集は `/tokushu/small-races/`、ジャンル別の記事はその下の `program`・`comedian`・`oneoff`・`newcomer`、歴代優勝者は `/races/small/`。主要な大会の結果（`competitionResults`）とは分け、ランキングや戦績の集計には含めない。優勝者を足すときは、当サイトに登録があれば `WINNER_IDS` にも id を足す
- 登録済みの芸人と同名の別人が事務所公式にいるときは、`data/agencies.json` のその人に `"distinct": true` を付ける。付けないと名前で統合される
- 師弟関係の一覧は `/shitei/`。登録された師弟関係（`master`）だけを、師匠のいない師匠を起点に系譜として並べ、確度と根拠を添える。先輩・後輩や共演は含めない
- 内部リンク: 一覧どうしは `components/cross-links.tsx`（載っている芸人を出身地・生まれ年・デビュー年・NSCの期・事務所・趣味・血液型で数え、多いものへつなぐ。集計は `app/cross-links.ts`）、番組どうしは `lib/program-links.ts`（出演芸人の重なり）、特集どうしは `app/tokushu/layout.tsx`（`catalog` に載せれば自動で相互にリンクされる）でつなぐ。noindex の一覧へはリンクしない。ヘッダーにない一覧は `lib/nav.ts` の `FOOTER_NAV` でフッターに出す
- 件数の多い一覧（事務所・五十音・デビュー年・NSCの期）はページ分けする（`lib/paging.ts`）。1ページ目は従来の URL のまま、2ページ目以降は `<一覧のURL>page/<番号>/`。各ページの canonical は自分自身で、検索に出す一覧の2ページ目以降もサイトマップに載せる
