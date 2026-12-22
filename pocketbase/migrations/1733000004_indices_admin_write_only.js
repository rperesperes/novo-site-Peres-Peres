// Permissão de escrita nos índices financeiros: somente o administrador do site.
// - indices e index_entries: leitura pública permanece (o site lê os valores sem login);
//   criar, alterar e apagar fica restrito ao administrador do escritório
//   (rafael@peresperes.com.br). Superusuários do PocketBase sempre passam pelas regras.
// - Mesmo padrão da migração 1733000001_lock_leads_and_signup.js (regra de e-mail literal).
migrate(
  (app) => {
    const ADMIN_EMAIL = 'rafael@peresperes.com.br'
    // Escrita: apenas o administrador do site (superusuários passam fora das regras).
    const ADMIN_WRITE = "@request.auth.id != '' && @request.auth.email = '" + ADMIN_EMAIL + "'"
    // Leitura: pública, sem exigir login (regra vazia "" = qualquer pessoa).
    const PUBLIC_READ = ''

    const indicesCol = app.findCollectionByNameOrId('indices')
    indicesCol.listRule = PUBLIC_READ
    indicesCol.viewRule = PUBLIC_READ
    indicesCol.createRule = ADMIN_WRITE
    indicesCol.updateRule = ADMIN_WRITE
    indicesCol.deleteRule = ADMIN_WRITE
    app.save(indicesCol)

    const entriesCol = app.findCollectionByNameOrId('index_entries')
    entriesCol.listRule = PUBLIC_READ
    entriesCol.viewRule = PUBLIC_READ
    entriesCol.createRule = ADMIN_WRITE
    entriesCol.updateRule = ADMIN_WRITE
    entriesCol.deleteRule = ADMIN_WRITE
    app.save(entriesCol)
  },
  (app) => {
    // Reversão: restaura as regras anteriores (leitura e escrita para autenticados),
    // estado que as coleções tinham antes desta migração.
    const AUTH_ONLY = "@request.auth.id != ''"

    const indicesCol = app.findCollectionByNameOrId('indices')
    indicesCol.listRule = AUTH_ONLY
    indicesCol.viewRule = AUTH_ONLY
    indicesCol.createRule = AUTH_ONLY
    indicesCol.updateRule = AUTH_ONLY
    indicesCol.deleteRule = AUTH_ONLY
    app.save(indicesCol)

    const entriesCol = app.findCollectionByNameOrId('index_entries')
    entriesCol.listRule = AUTH_ONLY
    entriesCol.viewRule = AUTH_ONLY
    entriesCol.createRule = AUTH_ONLY
    entriesCol.updateRule = AUTH_ONLY
    entriesCol.deleteRule = AUTH_ONLY
    app.save(entriesCol)
  },
)
