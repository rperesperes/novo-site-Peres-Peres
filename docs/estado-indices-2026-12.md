# Estado dos índices financeiros — registro fotográfico de 7 de dezembro de 2026

Este arquivo é um registro fotográfico do estado real da coleção "indices" do banco
PocketBase, lido em 7 de dezembro de 2026, para referência antes da mudança de permissão
de escrita das coleções de índices. Não é exibido no site e não alimenta nenhuma
calculadora: os valores usados pelo site continuam sendo lidos do banco em tempo real.

Cada item abaixo foi lido diretamente da coleção "indices" (campos: name, slug,
current_value, effective_date, update_source, last_updated_at). Os horários de
last_updated_at estão em UTC, exatamente como gravados no banco.

## Índices (7 registros)

### 1. IGP-M (FGV)

- slug: igp-m
- valor gravado (current_value): 1,24%
- data de vigência (effective_date): 01/11/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

### 2. INPC

- slug: inpc
- valor gravado (current_value): 0,22%
- data de vigência (effective_date): 01/10/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

### 3. IPCA

- slug: ipca
- valor gravado (current_value): 0,14%
- data de vigência (effective_date): 01/10/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

### 4. Salário mínimo federal

- slug: salario-minimo-federal
- valor gravado (current_value): 1621
- data de vigência (effective_date): 01/01/2026
- fonte da última atualização (update_source): manual
- última atualização (last_updated_at): 2026-11-03 12:44:00.115Z

### 5. Taxa referencial

- slug: taxa-referencial
- valor gravado (current_value): 0,1445%
- data de vigência (effective_date): 27/11/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

### 6. Taxa Selic

- slug: taxa-selic
- valor gravado (current_value): 0,97%
- data de vigência (effective_date): 01/11/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

### 7. Taxa Selic anualizada base 252

- slug: taxa-selic-anualizada-base-252
- valor gravado (current_value): 13,65%
- data de vigência (effective_date): 30/11/2026
- fonte da última atualização (update_source): automatica
- última atualização (last_updated_at): 2026-12-01 08:00:00.504Z

## Contexto da rodada

- Permissões anteriores das coleções "indices" e "index_entries": qualquer usuário
  autenticado podia ler e escrever (regra "@request.auth.id != ''" nas cinco regras).
- A partir da migração 1733000004_indices_admin_write_only, apenas o administrador do
  site (rafael@peresperes.com.br) e superusuários do PocketBase criam, alteram ou apagam
  registros; a leitura permanece pública em ambas as coleções.
- Não houve alteração de valores, fórmulas ou páginas de calculadoras nesta rodada.
