# Football Emblem Archive（サッカーエンブレム図鑑）

ヨーロッパ各国の1部・2部（イングランドは3部まで）と、日本（J1〜J3・JFL）・南北アメリカ・サウジの1部クラブのエンブレムを一覧し、国・色・形・リーグで絞り込める個人用の図鑑サイト。
**ユーザーへの返答は日本語で。** 自宅用（個人利用）であることはユーザー確認済み。

- 公開：GitHub Pages（`origin` = https://github.com/ske80225-lab/football-emblem-archive.git, `main`）
- 構成：素の HTML / CSS / JavaScript（ビルドなし・フレームワークなし）。`file://` でも動くよう ES Modules は使わず `<script>` を順に読む
- デザイン：Figma `SXUNVNetW0Xc5U9a25mZtU`
  - 一覧（PC_トップページ）node `63:4133`
  - 検索メニューを開いた状態（PC_search open）node `65:4485`

## ファイル構成

| パス | 役割 |
|---|---|
| `index.html` | ヘッダー（右上 search アイコン）／一覧グリッド／検索パネル（右からスライド）／詳細モーダル `<dialog>` |
| `css/style.css` | 全スタイル |
| `js/master.js` | マスターデータ：`COUNTRIES`（key・日本語名・flagcdn コード）、`COLORS`（hex とカラーゲージ上の位置 `pos`）、`SHAPES`（24×24 シルエット `icon`）、`DIVISIONS`（Div. 1〜4）、`LEAGUES`（国→[1部名, 2部名, 3部名…]）、`lookup()` `shapeIcon()` |
| `js/data/clubs.js` | `window.CLUBS` 配列。国・部ごとに `/* ---------- イングランド 1部 ---------- */` の見出しで区切る |
| `js/data/national.js` | 代表チーム（`window.CLUBS.push(...)`。`division: 0`＝National、`fifaRank`、`city` に協会名、`league` に所属連盟） |
| `js/emblem.js` | `renderEmblem(club)`。画像が読めない／`emblem: null` のときは色と形からダミー SVG を生成。429 対策で1回だけ再読込 |
| `js/app.js` | 一覧描画・絞り込み・カラーゲージ並び替え・検索パネル開閉・詳細モーダル・ハッシュルーティング |
| `js/grid-cols.js` | 一覧の列数変更。スマホは一覧の上で2本指ピンチ、PC はトラックパッドのピンチ／Ctrl＋ホイール（写真アプリ風。広げると列が減る）。列数は localStorage `emblem.gridCols` に保存、上限はカード幅48px・16列 |
| `js/country-map.js` | 検索パネルの世界地図。`CountryMap.mount(要素, { onToggle, isSelected })` → `{ sync() }` |
| `js/data/worldmap.js` | 世界地図データ `WORLD_MAP`（国境の SVG パス・ラベル位置・地域ボタンの範囲）。`tools/build_worldmap.mjs` で生成 |
| `js/print.js` | 印刷リスト（モーダル）と A4 印刷。`openPrintList(clubs)` で開く |
| `tools/` | クラブ追加用スクリプト（下記）。中間ファイルは `tools/_work/`（git 対象外） |
| `images/ui/` | Figma から書き出した UI アイコン（search / close / plus / shape-circle） |

## クラブデータの形（`js/data/clubs.js`）

```js
{
  id: "arsenal", name: "アーセナル", country: "england", division: 1,
  city: "ロンドン", founded: 1886, nickname: "ガナーズ",
  stadium: "エミレーツ・スタジアム", capacity: 60704,
  colors: ["red", "white", "yellow"], shapes: ["shield"], motif: "大砲",
  emblem: "https://upload.wikimedia.org/...",   // Wikipedia/Commons の画像URL（直リンク）。無ければ null
  titles: [{ name: "リーグ", count: 13 }, ...],  // 無ければ []
}
```

- **表示名はすべて日本語**（クラブ名・都市・スタジアム・愛称・リーグ名）。英字のまま入れない
- `country` `colors` `shapes` はキーで指定し、表示名は `master.js` 側で管理
- 所属リーグ名はデータに書かず、`LEAGUES[country][division-1]` から自動で決まる（昇格・降格は `division` を変えるだけ）
- `shapes` は複数可。形キー：`circle` 円形 / `shield` 盾型 / `tall` 縦長 / `wide` 横長 / `animal` 動物・人物モチーフ / `letter` 文字・イニシャル中心 / `other` その他
- `colors` キー：`red` `orange` `yellow` `white` `green` `blue` `purple` `black` `other`（多い順、最大4つ）
- `id` は詳細URL `#/club/<id>` に使うので、一度決めたら変えない。重複禁止
- `titles` と `motif` が入っているのは最初の15クラブ（アーセナル、リヴァプール、マンU、チェルシー、サウサンプトン、バルセロナ、レアル、ユヴェントス、サンプドリア、バイエルン、シャルケ、PSG、アヤックス、ベンフィカ、セルティック）のみ。残りは空

## UI 仕様（Figma 反映後）

- 一覧：白カードのグリッド（背景 `#2c3437`）。カードは エンブレム／国旗＋`Div. 1`／クラブ名
- 列数はピンチで自由に変えられる（ユーザー指示：iPhone 写真アプリのように）。カード幅200px以下は文字を小さく、120px以下はエンブレムのみ（`.club-grid > li` のコンテナクエリ）
- 検索パネルの閉じるボタンは `position: sticky` でパネルをスクロールしても右上に固定（ユーザー指示）
- カードクリック → 詳細モーダル（内容は以前のまま。カテゴリー表記は `Div. 1` / `Div. 2`）
- 右上の search アイコン → 右からパネルが開く。幅1200px以上は一覧に重ねず、パネル幅の分だけ一覧を縮める（列数は幅に応じて変わる、カードも操作可、外側クリックでは閉じない）。1199px以下は一覧の上に重なる
  - Team Name：名前・都市・愛称の部分一致（ひらがな⇔カタカナ・全角半角・中黒を無視）
  - Team Type：ALL / Club / National（Club＝`division` 1〜4、National＝`division: 0`）。National を選ぶと League は ALL に戻り、選べなくなる
  - Country：**常にタグ表示**（`COUNTRIES` から自動生成した国旗付きピル）。横の **Tag / Map** で Map を押すと世界地図のモーダルが開き、閉じると Tag に戻る。どちらで選んでも同じ `state.countries`（複数選択＝OR）
    - Map：世界地図を**モーダル（`#mapModal`）で画面いっぱいに**開く（パネルに「地図を開く」ボタンは置かない：ユーザー指示）。モーダルの Clear は国の選択だけ解除、Done／背景クリック／Esc で閉じる（Esc で検索パネルは閉じない）。地図の表示範囲は枠の縦横比に合わせ、縦長の画面（スマホ）で最初に開いたときは Europe を表示
    - 地図の中身：Natural Earth 1:50m map units、Natural Earth 図法。収録国だけ押せて、選択中は黄色。小さい国は丸いマーカーも出る（国が 12px 以上に見えるズームでは消える）。ドラッグで移動、ホイール／ピンチ／±で拡大縮小（最大は表示幅16＝世界全体の約60倍。これ以上は国境データが粗く見える）。操作中は viewBox を変えず SVG を CSS transform で動かし、指を離す／160ms止まると viewBox に確定（スマホで滑らかにするため）。ピンチは指の中点に合わせて移動もする。World / Europe / Americas / Asia / Africa ボタンで移動。イギリスはイングランド・スコットランド・ウェールズ・北アイルランドに分かれている。北キプロスなど `ISO_A2_EH` が -99 の地域は押せない
    - 国を追加したら、`COUNTRIES` の `flag` が地図の国コード（ISO 3166-1 alpha-2 の小文字）と合っていれば自動で押せるようになる
  - Color：グラデーションのゲージ。動かすと、つまみ位置に近い色を持つクラブ順に**並び替え**（絞り込みではない）。色の位置は `COLORS[].pos`。「なんとなく合っていればOK」とユーザー指示あり
  - Shape：形のシルエットアイコン（文字ではなくアイコンで、というユーザー指示）
  - League：ALL / Div. 1〜4（`DIVISIONS` の key 1〜4 から自動生成。National はここには出さず Team Type で選ぶ。3部はイングランドと日本、4部は日本の JFL のみ）
  - 下部ボタン（Figma `89:3520` 付近）：**Search**（メニューを閉じて先頭へ）／**Print**（絞り込み結果を印刷リストで開く）／**Clear**（すべてクリア）
- 項目どうしは AND、同じ項目内は OR

### 印刷（`js/print.js`）

- 印刷リスト：順位（1からの連番）・エンブレム・チーム名（書き換え可、図鑑データは変えない）・削除。並べ替えは「⋮⋮」ドラッグ（pointer events）か順位の数字入力。「元に戻す」で開いた時の状態へ
- 紙面：A4 縦・余白 13mm×11mm、幅 188mm、2列の表（順位 9mm／エンブレム 15mm／名前）、行高 12.4mm、名前は `#1f3fa8`。ユーザー提供の `a4_table.html` が実寸の見本
- 1ページ最大40件（1列20行）。各ページで左右の行数をなるべく均等に。タイトル「クラブ一覧／全◯件」は1ページ目のみ
- 紙面は一覧の変更時に `#printSheet` へ先に組み立て、画像が揃うまで Print を無効にしておく。Print のタップでは `await` を挟まず同期で `window.print()` を呼ぶ（スマホのブラウザはタップから時間が空くと無視する。iOS の `afterprint` も当てにならないのでモーダルは閉じない）。`@media print` で紙面以外を非表示
- iOS のホーム画面アプリ（`navigator.standalone`）は `window.print()` が効かないことがあるため、モーダルに Safari で開く案内を出す

## 収録状況（2026-11-07 時点：34か国・1034クラブ）

イングランド・スペイン・イタリア・ドイツ・フランス・オランダ・ポルトガル・ベルギー・トルコ・オーストリア・スコットランド・チェコ・ノルウェー・ポーランド・ギリシャ・ウクライナ・デンマーク・スイス・クロアチア・スウェーデン・スロバキア・セルビア・フィンランド・ブルガリア・キプロス・ボスニア・ヘルツェゴビナ（1部のみ、2部は不要とユーザー指示）・ルーマニア。いずれも1部・2部。**イングランドのみ3部（EFLリーグ1・24クラブ）まで**収録（ユーザー指示）。

ヨーロッパ以外（2026-10-12 追加・ユーザー指示）：日本 J1・J2・J3（各20）＋**JFL を Div. 4**（16。2026-11-07 追加・ユーザー指示）／MLS（1部のみ。アメリカ27＋カナダ3。カナダのクラブは国旗のため `country: "canada"` に分け、リーグ名は同じ「メジャーリーグサッカー」）／メキシコ・ブラジル・アルゼンチン・サウジアラビア（いずれも1部のみ）。

- シーズンは 2026–27（ノルウェー・スウェーデン・フィンランド・MLS・ブラジル・アルゼンチンは2026年シーズン。Jリーグは2026–27から秋春制）
- **リザーブチームは除外**（B / II / Jong / U23 / Futures / NXT / -2 など。トップと同じエンブレムのため）
- 推定・要注意：
  - オーストリア2部：今季記事が無く、2025–26 の顔ぶれから昇降格を反映して推定
  - キプロス2部：Wikipedia に今季記事が無く、Flashscore の 2026/2027 順位表で所属確認
  - セルビア1部：今季14クラブ（FotMob でも確認済み）
- JFL：所属は JFL 公式（https://www.jfl.or.jp/jfl-pc/view/s.php?a=1）で確認。エンブレムは Wikipedia にある5クラブ以外を `images/emblems/<id>.png|svg` に保存（JFL 公式の90px版は画質が低いので全て差し替え済み）。入手元：ラインメール青森＝青森市サイト、ブリオベッカ浦安・市川／ヴィアティン三重／ミネベアミツミFC／クリアソン新宿／ジェイリースFC／横河武蔵野FC（SVG）＝各クラブ公式サイト、Honda FC＝Honda 公式、ヴェルスパ大分＝ユーザー指定の画像、沖縄SV／FCマルヤス岡崎＝TheSportsDB（512px。沖縄SV公式は2026-11時点でメンテナンス中、FotMob にも未収録）。白背景の画像は外周の白だけを透過し、600px 以内に縮小
- Wikipedia に画像が無い／URL が 404 になったクラブ（41件）は FotMob の 192px ロゴを `images/emblems/<id>.png` に保存して補完（`https://images.fotmob.com/image_resources/logo/teamlogo/<teamId>.png`。チームIDは FotMob の検索で、リーグ名まで照合して特定）

## 代表チーム（2026-12-13 追加・ユーザー指示）

- FIFAランキング男子 **上位100**（2026-11-25 時点、FotMob。1〜50位は ESPN の11月版とも同じ顔ぶれ。51〜100位は 2026-12-13 追加）。検索パネルの Team Type「National」（`division: 0`）で絞り込める
- エンブレムは英語版 Wikipedia 記事のバッジ（`tools/nt_fetch.py [開始 終了]` → `_work/nt_parsed*.json`、日本語表記・色・形は `_work/nt_ja*.txt` から生成。Wikipedia の画像取得は 429 が出やすいので間隔を空ける）。トルコ・ポーランド・ハンガリーはユニフォームの国旗・国章型エンブレムをそのまま採用。イスラエル・ベトナム・ベラルーシは記事の画像が国旗・国章だったため協会ロゴに、北アイルランドは記事の画像に市松模様が焼き込まれていたため協会ロゴに差し替え。スイス（ASF/SFV）とニュージーランド（シダの葉＋NEW ZEALAND FOOTBALL）はユーザー指定の協会ロゴを白地透過して `images/emblems/nt-<country>.png` に保存
- 2026-12-19：英語版 Wikipedia の代表記事から非フリーのバッジ画像が削除され（記事は国旗等に置換）、19か国（セネガル・ロシア・DRコンゴ・マリ・ブルキナファソ・カタール・カーボベルデ・北マケドニア・モンテネグロ・ボリビア・オマーン・アンゴラ・ベナン・ハイチ・ガボン・シリア・ザンビア・モザンビーク・タジキスタン）がリンク切れに。TheSportsDB（テストキー `123`。旧キー `3` は廃止）の 512px バッジを `images/emblems/nt-<country>.png` に保存して差し替え。ほかの代表も今後同様に消える可能性あり
- 詳細モーダルは代表だけ「FIFAランキング／協会創設／ホームスタジアム／所属連盟」を表示。主要タイトルは未入力
- クラブ未収録の国（モロッコ等67か国）は `COUNTRIES` 末尾に「代表チームのみ」として追加済み

## クラブ・国を追加する手順

所属確認の参考サイト（ユーザー指定）：FotMob https://www.fotmob.com/ja ／ Flashscore https://www.flashscore.co.jp/

1. **国の追加**：`js/master.js` の `COUNTRIES`（key・日本語名・flagcdn の国コード）と `LEAGUES` に追記。`index.html` の meta description の「◯か国」も更新
2. **所属クラブ**：`tools/fetch_clubs.py` の `LEAGUES` に `(country, div, "英語版シーズン記事名")` を書き `python3 fetch_clubs.py teams`。`_work/teams_raw.json` の候補（"Stadiums and locations" / "Teams" / "League table" 節）からスタジアム名・地域名・代表チーム・リザーブを除き、`_work/teams.json` を作る。記事が無い・人数が合わないリーグは FotMob / Flashscore の順位表で照合
3. `python3 fetch_clubs.py fetch` → `python3 fetch_clubs.py analyze`（数分。Wikipedia API は 1秒間隔＋429時リトライ）
4. **日本語表記**：`_work/parsed.json` を見て `_work/ja.txt` を書く（`idx|クラブ名|都市|スタジアム|愛称`）。日本語版記事があればその表記、無ければカタカナで補う。愛称は代表的なもの1つ（意味があれば「カナ（意味）」）
5. **形の分類**：エンブレムを一覧表示する確認ページで目視し `_work/shapes.txt` を書く（自動判定は精度が低いので使わない）
6. `python3 append_clubs.py` で `clubs.js` 末尾に追記（国の途中の部を足したときは、ブロックを同じ国の直後へ移す） → `node` で件数・id重複・未登録の国が無いか確認 → ブラウザで表示確認

## 作業メモ

- Wikipedia の画像は `upload.wikimedia.org` / `thumb.wikimedia.org` に直リンク（ダウンロードはしていない）。リンク切れになるとダミー表示になるので、ときどき全URLの生死を確認する（2026-12-19 に全件確認：404 は24件で、クラブ5件は Wikipedia の新URL、代表19件はローカル画像に差し替え済み。HEAD を3並列で投げると 429／タイムアウトで「応答なし」が多く出るが、ほとんどは再確認すると 200）。thumb の幅は標準サイズ（120 / 250 / 330 / 500 など）しか使えない
- プレビューは Desktop 配下を直接配信できない（権限エラー）ため、スクラッチパッドにコピーして `python3 -m http.server` で配信していた（設定は `キャラクター図鑑_20260811/.claude/launch.json` の `emblem` / `emblem-work`）
- 色の自動推定は HSV で分類。金・銀は `orange` / `other` になりがち
