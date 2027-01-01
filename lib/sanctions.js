// Sanctions temporaires enregistrées dans db.json : elles survivent à un redémarrage
// et ne dépendent pas de setTimeout, limité à 24,8 jours.
const parseDuration = require('parse-duration'),
    db = require('./db')

const CHECK_INTERVAL = 5000
const RETRY_DELAY = 60000
const MAX_ATTEMPTS = 10
const MAX_DURATION = 10 * 365 * 24 * 60 * 60 * 1000
const MAX_INPUT_LENGTH = 32
// Membre, utilisateur, rôle ou ban inexistant : il n'y a plus rien à lever
const ALREADY_LIFTED = [10007, 10011, 10013, 10026]

const isSame = (a, b) => a.type === b.type && a.guild === b.guild && a.user === b.user

async function lift(client, sanction) {
    const guild = client.guilds.cache.get(sanction.guild)
    if (!guild) throw new Error('Serveur introuvable')
    if (sanction.type === 'ban') await guild.members.unban(sanction.user)
    else {
        const member = await guild.members.fetch(sanction.user)
        await member.roles.remove(sanction.role)
    }
    const channel = guild.channels.cache.get(sanction.channel)
    if (channel) channel.send(`***<@${sanction.user}> a été ${sanction.type === 'ban' ? 'débanni' : 'unmute'}.***`).catch(console.error)
}

async function check(client) {
    for (const sanction of client.db.sanctions.filter(({ expires }) => expires <= Date.now())) {
        // Annulée ou remplacée pendant le traitement des précédentes
        if (!client.db.sanctions.includes(sanction)) continue
        try {
            await lift(client, sanction)
        } catch (err) {
            sanction.attempts = (sanction.attempts || 0) + 1
            if (!ALREADY_LIFTED.includes(err.code) && sanction.attempts < MAX_ATTEMPTS) {
                console.error('Sanction non levée, nouvel essai dans une minute :', err.message)
                sanction.expires = Date.now() + RETRY_DELAY
                db.save(client.db)
                continue
            }
            if (!ALREADY_LIFTED.includes(err.code)) console.error('Sanction abandonnée, à lever à la main :', sanction, err.message)
        }
        client.db.sanctions = client.db.sanctions.filter(other => other !== sanction)
        db.save(client.db)
    }
}

module.exports = {
    // Renvoie null si la durée est invalide, négative ou trop longue
    parse: input => {
        if (!input || input.length > MAX_INPUT_LENGTH) return null
        const duration = parseDuration(input)
        return duration > 0 && duration <= MAX_DURATION ? duration : null
    },
    add: (client, sanction) => {
        client.db.sanctions = client.db.sanctions.filter(other => !isSame(other, sanction))
        client.db.sanctions.push(sanction)
        db.save(client.db)
    },
    cancel: (client, sanction) => {
        if (!client.db.sanctions.some(other => isSame(other, sanction))) return
        client.db.sanctions = client.db.sanctions.filter(other => !isSame(other, sanction))
        db.save(client.db)
    },
    start: client => {
        let running = false
        const tick = async () => {
            if (running) return
            running = true
            try {
                await check(client)
            } catch (err) {
                console.error(err)
            } finally {
                running = false
            }
        }
        tick()
        setInterval(tick, CHECK_INTERVAL)
    }
}
