// Usage: pnpm new:sport <id>          e.g. pnpm new:sport volleyball
// Creates packages/core/src/sports/<id>/ and registers it (sports/index.ts, sports/messages.ts).
import { renameSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/apps.ts'
import { copyTemplate, exists, fail, insertAfterLast, pascal, TEMPLATES } from './lib/scaffold.ts'

const id = process.argv[2]
if (!id || !/^[a-z][a-z0-9]*$/.test(id))
  fail('usage: pnpm new:sport <id>  (lowercase letters and digits, e.g. volleyball)')

const sportsDir = join(ROOT, 'packages/core/src/sports')
const dir = join(sportsDir, id)
if (exists(dir)) fail(`${dir} already exists`)

const vars = { id, Name: pascal(id) }
copyTemplate(join(TEMPLATES, 'sport'), dir, vars)
// the test file is named after the sport
renameSync(join(dir, 'test.ts'), join(dir, `${id}.test.ts`))

insertAfterLast(
  join(sportsDir, 'index.ts'),
  /^import .* from '\.\/\w+\/index\.ts'$/,
  `import { ${id} } from './${id}/index.ts'`,
)
insertAfterLast(join(sportsDir, 'index.ts'), /^ {2}\w+,$/, `  ${id},`)
insertAfterLast(
  join(sportsDir, 'messages.ts'),
  /^import \w+ from '\.\/\w+\/i18n\.ts'$/,
  `import ${id} from './${id}/i18n.ts'`,
)
insertAfterLast(join(sportsDir, 'messages.ts'), /^ {2}\w+,$/, `  ${id},`)

console.log(
  `✔ sport "${id}" created in packages/core/src/sports/${id}/ (index.ts, i18n.ts, ${id}.test.ts)`,
)
console.log(`\nNext: edit the rules in packages/core/src/sports/${id}/index.ts, then`)
console.log(`  pnpm new:board ${id} classic`)
