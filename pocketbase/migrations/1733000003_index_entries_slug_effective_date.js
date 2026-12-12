// Garante índice em index_entries para (index_slug, effective_date), usado pela
// consulta de vigência mais recente (limite 1, ordenada por effective_date desc).
// Se já existir um índice que cubra esses dois campos, nada é alterado.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('index_entries')
    const jaExiste = (col.indexes || []).some((idx) =>
      /\(\s*index_slug\s*,\s*effective_date\s*\)/i.test(String(idx)),
    )
    if (!jaExiste) {
      col.indexes.push(
        'CREATE INDEX idx_entries_index_slug_effective_date ON index_entries (index_slug, effective_date)',
      )
      app.save(col)
    }
  },
  (app) => {
    // Reversão intencionalmente vazia: não remove índices existentes.
  },
)
