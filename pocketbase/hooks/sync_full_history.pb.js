// Hook para sincronizar e persistir o histórico completo diretamente das APIs oficiais
routerAdd(
  'POST',
  '/backend/v1/indices/seed-full-history',
  (e) => {
    // Acesso restrito: exige usuário autenticado com permissão de administrador
    // (superusuário do PocketBase ou o e-mail do administrador do escritório).
    var authUser = e.auth
    var isSuperuser = false
    var isAdminEmail = false
    try {
      if (authUser && authUser.collection) {
        isSuperuser = authUser.collection().name === '_superusers'
      }
    } catch (_) {}
    try {
      if (authUser) {
        isAdminEmail =
          String(authUser.getString('email') || '').trim() === 'rafael@peresperes.com.br'
      }
    } catch (_) {}
    // Confirma o e-mail no registro real da coleção users, pelo id autenticado.
    // O e-mail informado na requisição não basta: o registro precisa ser de administrador.
    if (authUser && !isSuperuser && isAdminEmail) {
      try {
        var adminUserRec = $app.findRecordById('users', authUser.id)
        isAdminEmail =
          String(adminUserRec.getString('email') || '').trim() === 'rafael@peresperes.com.br'
      } catch (_) {
        isAdminEmail = false
      }
    }
    if (!authUser || (!isSuperuser && !isAdminEmail)) {
      return e.json(403, { error: 'Acesso restrito a administradores autenticados.' })
    }

    var nowIso = new Date().toISOString()

    var EXPECTED_SGS_MAP_SEED = {
      'taxa-selic': '4390',
      'taxa-selic-anualizada-base-252': '1178',
      'taxa-referencial': '226',
      ipca: '433',
      inpc: '188',
      'igp-m': '189',
    }

    function validateSeriesMatchSeed(slug, seriesCode) {
      var expected = EXPECTED_SGS_MAP_SEED[slug]
      if (expected && String(expected) !== String(seriesCode)) {
        console.error(
          '[BLINDAGEM SGS SEED] Rejeitada tentativa de gravar Série ' +
            seriesCode +
            ' no índice ' +
            slug,
        )
        return false
      }
      return true
    }

    // Fase de coleta: apenas monta a lista de pontos (sem gravar nada).
    // Assim as chamadas HTTP ao BCB ficam fora da transação de gravação.
    var pending = []

    function queueEntry(slug, effectiveDate, value, source, notes, seriesCode) {
      if (seriesCode && !validateSeriesMatchSeed(slug, seriesCode)) {
        return false
      }
      pending.push({
        slug: slug,
        effectiveDate: effectiveDate,
        value: value,
        source: source,
        notes: notes,
      })
      return true
    }

    // Upsert de um ponto dentro da transação: busca existente por filtro com limite 1
    // e cria ou atualiza. Todas as chamadas usam txApp.
    function upsertEntryTx(txApp, entriesCol, indexCache, item) {
      var indexRec = indexCache.get(item.slug)
      if (!indexRec) {
        try {
          indexRec = txApp.findFirstRecordByData('indices', 'slug', item.slug)
        } catch (_) {
          return false
        }
        indexCache.set(item.slug, indexRec)
      }

      var found = txApp.findRecordsByFilter(
        'index_entries',
        'index_slug = {:slug} && effective_date = {:date}',
        '',
        1,
        0,
        { slug: item.slug, date: item.effectiveDate },
      )

      if (found && found.length > 0) {
        var existing = found[0]
        existing.set('value', item.value)
        existing.set('source', item.source)
        if (item.notes) existing.set('notes', item.notes)
        txApp.save(existing)
      } else {
        var entry = new Record(entriesCol)
        entry.set('index_id', indexRec.id)
        entry.set('index_slug', item.slug)
        entry.set('effective_date', item.effectiveDate)
        entry.set('value', item.value)
        entry.set('source', item.source)
        entry.set('notes', item.notes || '')
        txApp.save(entry)
      }
      return true
    }

    function fetchSeries(code) {
      try {
        var res = $http.send({
          url: 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.' + code + '/dados?formato=json',
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          },
          timeout: 45,
        })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          var arr = res.json || JSON.parse(res.body || '[]')
          if (Array.isArray(arr)) return arr
        }
      } catch (_) {}
      return null
    }

    var summary = []

    function queueMonthlySeries(slug, code, data, notes) {
      for (var i = 0; i < data.length; i++) {
        var pt = data[i]
        queueEntry(slug, pt.data, pt.valor.replace('.', ',') + '%', 'automatica', notes, code)
      }
      summary.push({
        code: code,
        slug: slug,
        total: data.length,
        first: data[0],
        last: data[data.length - 1],
      })
    }

    // 1. Selic mensal (4390)
    var selicData = fetchSeries('4390')
    if (selicData && selicData.length > 0) {
      queueMonthlySeries('taxa-selic', '4390', selicData, 'Oficial BCB SGS 4390')
    }

    // 2. IGP-M mensal (189)
    var igpmData = fetchSeries('189')
    if (igpmData && igpmData.length > 0) {
      queueMonthlySeries('igp-m', '189', igpmData, 'Oficial FGV / BCB SGS 189')
    }

    // 3. IPCA mensal (433)
    var ipcaData = fetchSeries('433')
    if (ipcaData && ipcaData.length > 0) {
      queueMonthlySeries('ipca', '433', ipcaData, 'Oficial IBGE / BCB SGS 433')
    }

    // 4. INPC mensal (188)
    var inpcData = fetchSeries('188')
    if (inpcData && inpcData.length > 0) {
      queueMonthlySeries('inpc', '188', inpcData, 'Oficial IBGE / BCB SGS 188')
    }

    // 5. TR (226) - Coleta de 1991 a 2026 das taxas fixadas em 01/MM/AAAA de cada mês
    // Consulta em blocos de 5 anos para cobrir toda a história desde 01/02/1991 até 2026
    var trFirst = null
    var trLast = null
    var trCount = 0
    for (var yr = 1991; yr <= 2026; yr += 5) {
      var endYr = Math.min(yr + 4, 2026)
      try {
        var trRes = $http.send({
          url:
            'https://api.bcb.gov.br/dados/serie/bcdata.sgs.226/dados?formato=json&dataInicial=01/01/' +
            yr +
            '&dataFinal=31/12/' +
            endYr,
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          },
          timeout: 20,
        })
        if (trRes.statusCode === 200) {
          var trArr = trRes.json || JSON.parse(trRes.body || '[]')
          if (Array.isArray(trArr)) {
            // Filtra o ponto do dia 1º de cada mês (ou primeiro dia útil do mês)
            var seenMonth = new Map()
            for (var ti = 0; ti < trArr.length; ti++) {
              var item = trArr[ti]
              var ym = item.data.substring(3) // MM/AAAA
              if (!seenMonth.get(ym)) {
                seenMonth.set(ym, true)
                var formattedTr = parseFloat(item.valor).toFixed(4).replace('.', ',') + '%'
                queueEntry(
                  'taxa-referencial',
                  item.data,
                  formattedTr,
                  'automatica',
                  'Oficial BCB SGS 226',
                  '226',
                )
                trCount++
                if (!trFirst) trFirst = item
                trLast = item
              }
            }
          }
        }
      } catch (_) {}
    }
    summary.push({
      code: '226',
      slug: 'taxa-referencial',
      total: trCount,
      first: trFirst,
      last: trLast,
    })

    // 6. Taxa Selic anualizada base 252 (1178) - Coleta de 1986 a 2026
    // Consulta de taxas consolidadas (primeiro dia de cada mês)
    var selic252First = null
    var selic252Last = null
    var selic252Count = 0
    for (var yr2 = 1986; yr2 <= 2026; yr2 += 5) {
      var endYr2 = Math.min(yr2 + 4, 2026)
      try {
        var s252Res = $http.send({
          url:
            'https://api.bcb.gov.br/dados/serie/bcdata.sgs.1178/dados?formato=json&dataInicial=01/01/' +
            yr2 +
            '&dataFinal=31/12/' +
            endYr2,
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          },
          timeout: 20,
        })
        if (s252Res.statusCode === 200) {
          var s252Arr = s252Res.json || JSON.parse(s252Res.body || '[]')
          if (Array.isArray(s252Arr)) {
            var seenMonth2 = new Map()
            for (var si = 0; si < s252Arr.length; si++) {
              var item2 = s252Arr[si]
              var ym2 = item2.data.substring(3) // MM/AAAA
              if (!seenMonth2.get(ym2)) {
                seenMonth2.set(ym2, true)
                var formattedS252 = parseFloat(item2.valor).toFixed(2).replace('.', ',') + '%'
                queueEntry(
                  'taxa-selic-anualizada-base-252',
                  item2.data,
                  formattedS252,
                  'automatica',
                  'Oficial BCB SGS 1178',
                  '1178',
                )
                selic252Count++
                if (!selic252First) selic252First = item2
                selic252Last = item2
              }
            }
          }
        }
      } catch (_) {}
    }
    summary.push({
      code: '1178',
      slug: 'taxa-selic-anualizada-base-252',
      total: selic252Count,
      first: selic252First,
      last: selic252Last,
    })

    var reportValue = JSON.stringify({ executedAt: nowIso, summary: summary })

    // Fase de gravação: todas as gravações (pontos e relatório) numa única transação.
    // Se qualquer gravação falhar, a transação inteira é desfeita.
    $app.runInTransaction(function (txApp) {
      var entriesCol = txApp.findCollectionByNameOrId('index_entries')
      var indexCache = new Map()

      for (var n = 0; n < pending.length; n++) {
        upsertEntryTx(txApp, entriesCol, indexCache, pending[n])
      }

      // Salva o resumo de execução em system_settings (dentro da mesma transação)
      var rep = null
      try {
        rep = txApp.findFirstRecordByData('system_settings', 'key', 'LAST_FULL_HISTORY_SYNC')
      } catch (_) {}
      if (rep) {
        rep.set('value', reportValue)
        txApp.save(rep)
      } else {
        var c = txApp.findCollectionByNameOrId('system_settings')
        var nRep = new Record(c)
        nRep.set('key', 'LAST_FULL_HISTORY_SYNC')
        nRep.set('value', reportValue)
        nRep.set('description', 'Relatório de extensão histórica oficial')
        txApp.save(nRep)
      }
    })

    return e.json(200, { success: true, summary: summary })
  },
  $apis.requireAuth(),
)
