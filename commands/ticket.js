const config = require('../config.json'),
    db = require('../lib/db'),
    Discord = require('discord.js')

// Membres dont le ticket est en cours de création, pour bloquer les envois en rafale
const pending = new Set()
 
module.exports = {
    run: async (message, args, client) => {
        if (pending.has(message.author.id) || Object.values(client.db.tickets).some(ticket => ticket.author === message.author.id)) return message.channel.send('***Vous avez déjà un ticket d\'ouvert.***')
        pending.add(message.author.id)
        let channel
        try {
            channel = await message.guild.channels.create(`ticket ${message.author.username}`, {
                type: 'text',
                parent: config.ticket.category,
                permissionOverwrites: [{
                    id: message.guild.id,
                    deny: 'VIEW_CHANNEL'
                }, {
                    id: message.author.id,
                    allow: 'VIEW_CHANNEL'
                }, ...config.ticket.roles.map(id => ({
                    id,
                    allow: 'VIEW_CHANNEL'
                }))]
            })
            client.db.tickets[channel.id] = {
                author: message.author.id
            }
            db.save(client.db)
        } finally {
            pending.delete(message.author.id)
        }
        channel.send(new Discord.MessageEmbed()
            .setDescription(`***Bonjour ${message.member}, bienvenue dans votre ticket. Nous allons nous occuper de vous.***`))
        message.channel.send(`***Votre ticket ${channel} a été créé !***`)
    },
    name: 'ticket',
    guildOnly: true
}