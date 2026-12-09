// Fecha o vazamento de dados de leads e o cadastro público de contas.
// - contact_requests e newsletter_subscribers: somente o administrador do escritório
//   (rafael@peresperes.com.br) lista, visualiza, altera e exclui. A criação continua
//   pública (formulários do site).
// - users: createRule = null, ou seja, somente superusuário cria contas.
migrate(
  (app) => {
    const ADMIN_ONLY = "@request.auth.email = 'rafael@peresperes.com.br'"

    const contactCol = app.findCollectionByNameOrId('contact_requests')
    contactCol.listRule = ADMIN_ONLY
    contactCol.viewRule = ADMIN_ONLY
    contactCol.updateRule = ADMIN_ONLY
    contactCol.deleteRule = ADMIN_ONLY
    app.save(contactCol)

    const newsCol = app.findCollectionByNameOrId('newsletter_subscribers')
    newsCol.listRule = ADMIN_ONLY
    newsCol.viewRule = ADMIN_ONLY
    newsCol.updateRule = ADMIN_ONLY
    newsCol.deleteRule = ADMIN_ONLY
    app.save(newsCol)

    // null = somente superusuário pode criar (regra vazia ("") significaria acesso público)
    const usersCol = app.findCollectionByNameOrId('users')
    usersCol.createRule = null
    app.save(usersCol)
  },
  (app) => {
    // Reversão: restaura as regras de leads com checagem de autenticação.
    // A regra de cadastro de users não é reaberta aqui de propósito (cadastro público);
    // se for necessário, reabra manualmente no painel do PocketBase.
    const AUTH_ONLY = "@request.auth.id != ''"

    const contactCol = app.findCollectionByNameOrId('contact_requests')
    contactCol.listRule = AUTH_ONLY
    contactCol.viewRule = AUTH_ONLY
    contactCol.updateRule = AUTH_ONLY
    contactCol.deleteRule = AUTH_ONLY
    app.save(contactCol)

    const newsCol = app.findCollectionByNameOrId('newsletter_subscribers')
    newsCol.listRule = AUTH_ONLY
    newsCol.viewRule = AUTH_ONLY
    newsCol.updateRule = AUTH_ONLY
    newsCol.deleteRule = AUTH_ONLY
    app.save(newsCol)
  },
)
