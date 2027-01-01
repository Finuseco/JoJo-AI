// Recompose l'installateur Windows dans public/downloads (GitHub limite chaque fichier à 100 Mo).
const fs = require('node:fs'), path = require('node:path'), { createHash } = require('node:crypto');
const root = path.join(__dirname, '..'), source = path.join(root, 'downloads-src', 'windows'), target = path.join(root, 'public', 'downloads');
const manifest = JSON.parse(fs.readFileSync(path.join(source, 'manifest.json'), 'utf8'));
const data = Buffer.concat(manifest.parts.map(part => fs.readFileSync(path.join(source, part))));
const sha256 = createHash('sha256').update(data).digest('hex');
if (data.length !== manifest.size || sha256 !== manifest.sha256) throw new Error('Installateur Windows incomplet ou modifié : empreinte différente.');
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(path.join(target, manifest.file + '.tmp'), data);
fs.renameSync(path.join(target, manifest.file + '.tmp'), path.join(target, manifest.file));
fs.writeFileSync(path.join(target, manifest.file + '.sha256'), `${sha256}  ${manifest.file}\n`);
console.log(`${manifest.file} ${manifest.version} prêt (${data.length} octets).`);
