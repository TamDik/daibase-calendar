# Daibase Calendar

Markdown の日付付きリストを月間カレンダーとして表示する Daibase プラグインです。

## 使い方

1. Daibase の `Special:Plugins` で登録し有効にします。
2. Markdown ページに次のように記述します。

```markdown
---
daibase.view: calendar
calendar:
  month: 2026-06
---

- 2026-06-04 14:00 商品レビュー
- 2026-06-12 リリース
- [2026-06-21] 計画ミーティング
```

`calendar.month` には表示する月を `YYYY-MM` 形式で指定します。
予定は `YYYY-MM-DD タイトル` または `YYYY-MM-DD HH:MM タイトル` の形式で追加できます。

カレンダー上部のフォームから予定を入力すると、その場で表示を確認できます。現在の Daibase
Plugin Host はページ書き込み API を公開していないため、フォームで追加した内容はページへ直接保存されません。
「Markdownをコピー」から更新後の本文をコピーし、ページの編集画面へ反映してください。
