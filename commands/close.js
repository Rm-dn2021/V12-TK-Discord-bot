const db = require('../lib/db')
 
module.exports = {
    run: async (message, args, client) => {
        const channel = message.mentions.channels.first() || message.channel
        // Une mention peut désigner un salon d'un autre serveur où se trouve le bot
        if (!channel.guild || channel.guild.id !== message.guild.id) return message.channel.send('Ce salon n\'est pas un ticket.')
        if (!client.db.tickets[channel.id]) return message.channel.send('Ce salon n\'est pas un ticket.')
        if (!message.member.hasPermission('MANAGE_MESSAGES') && client.db.tickets[channel.id].author !== message.author.id) return message.channel.send('Vous n\'avez pas la permission de fermer ce ticket.')
        delete client.db.tickets[channel.id]
        db.save(client.db)
        await message.channel.send(`Le ticket ${channel.name} a été fermé !`)
        await channel.delete()
    },
    name: 'close',
    guildOnly: true
}