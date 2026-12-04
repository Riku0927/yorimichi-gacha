# GitHub Pages セットアップ手順

このガチャページをGitHub Pagesで公開するための手順です。

## 手順

1. **リポジトリのSettings（設定）を開く**
   - https://github.com/Riku0927/yorimichi-gacha/settings にアクセス

2. **左サイドバーから「Pages」を選択**

3. **Source（ソース）の設定**
   - Branch: `main`
   - Folder: `/ (root)`
   - 「Save」ボタンをクリック

4. **公開完了を待つ**
   - 数分後にページが公開されます
   - 公開URLは以下になります:
     - https://riku0927.github.io/yorimichi-gacha/

5. **動作確認**
   - 上記URLにアクセスしてガチャページが表示されることを確認

## 注意事項

- PRがマージされた後に、GitHub Pagesの設定を行ってください
- 初回の公開には数分かかる場合があります
- 以降、mainブランチへの変更は自動的に反映されます

## トラブルシューティング

### ページが表示されない場合

1. Settings > Pages で「Your site is published at ...」と表示されているか確認
2. mainブランチにindex.htmlが存在するか確認
3. ブラウザのキャッシュをクリアして再読み込み

### カスタムドメインを使用する場合

Settings > Pages > Custom domain から設定可能です。
