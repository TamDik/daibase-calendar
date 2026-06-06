# Repository Guidelines

## プロジェクト構成

このリポジトリは、Markdown の日付付きリストを月間表示する Daibase 向け React プラグインです。アプリ本体は `src/` にあり、`CalendarApp.tsx` が表示、`calendar.ts` が Markdown 解析と日付計算を担当します。`main.tsx` はエントリーポイントと MUI テーマを定義します。プラグイン定義は `manifest.json`、利用例は `examples/calendar.md` にあります。`scripts/inline-dist.mjs` は Vite の出力を単一の `dist/index.html` にまとめます。生成物の `dist/` は直接編集しないでください。

## ビルド・開発コマンド

- `pnpm install`: 依存関係をインストールします。
- `pnpm exec vite`: ローカル開発サーバーを起動します。
- `pnpm typecheck`: TypeScript を `strict` 設定で検査します。
- `pnpm lint`: ESLint を警告ゼロで実行します。
- `pnpm format:check`: Prettier による書式差分を検査します。
- `pnpm test`: Vitest の単体テストを1回実行します。
- `pnpm build`: 型検査、Vite ビルド、アセットのインライン化を順に実行します。
- `pnpm check`: CI と同じ全検査をまとめて実行します。

変更を提出する前に `pnpm check` を実行してください。

## コーディング規約

TypeScript/TSX は 2 スペースでインデントし、セミコロンとダブルクォートを使用します。React コンポーネントと型は `PascalCase`、関数・変数は `camelCase` にします。UI は MUI コンポーネントを優先し、スタイルはテーマまたは `sx` に配置してください。既存の責務分離を保ち、解析・日付処理は `calendar.ts`、UI 状態と描画は React コンポーネントに配置します。書式は Prettier、静的解析は ESLint に従い、必要に応じて `pnpm format` で修正します。

## テスト方針

単体テストには Vitest を使用し、対象の近くに `*.test.ts` または `*.test.tsx` として配置します。解析規則を変更する場合は、括弧付き日付、時刻なし予定、空タイトル、frontmatter の `calendar.month` をテストしてください。UI 変更では `pnpm exec vite` で 6 週分のグリッド、月外の日付、空状態も手動確認します。

## コミットと Pull Request

履歴では `Add calendar plugin` のような短い命令形の英語件名が使われています。1 コミットを1つの論理的変更に絞り、生成物や無関係な整形を混在させないでください。Pull Request には目的、主な変更、実行した検証コマンドを記載し、表示変更にはスクリーンショットを添付します。関連 Issue がある場合はリンクし、`manifest.json` の権限やバージョンを変更した場合は明記してください。
