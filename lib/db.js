const fs = require('fs'),
    path = require('path')

const DB_PATH = path.join(__dirname, '..', 'db.json')

module.exports = {
    load: () => {
        const content = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf8').trim() : ''
        return { tickets: {}, warns: {}, sanctions: [], ...(content ? JSON.parse(content) : {}) }
    },
    // Écrit dans un fichier temporaire pour ne pas corrompre la base si le bot s'arrête au milieu
    save: db => {
        fs.writeFileSync(`${DB_PATH}.tmp`, JSON.stringify(db))
        fs.renameSync(`${DB_PATH}.tmp`, DB_PATH)
    }
}
