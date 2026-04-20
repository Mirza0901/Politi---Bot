const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  Events
} = require('discord.js');
const cron = require('node-cron');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// 🔧 RET KUN DE HER 3
const TOKEN = process.env.TOKEN;
const CHANNEL_ID = "1495685820550479872";
const VAGTHAVENDE_ROLE_ID = "1470122320524873827";
const POLITI_ROLE_ID = "1470122320084467959";

// Gemmer dagens tilmeldinger
let dagensMønstring = {
  tilmeldt: [],
  forSent: [],
  vagthavende: []
};

// Embed
function lavEmbed() {
  const tilmeldtText = dagensMønstring.tilmeldt.length
    ? dagensMønstring.tilmeldt.map((x, i) => `${i + 1}. ${x}`).join("\n")
    : "Ingen endnu.";

  const forSentText = dagensMønstring.forSent.length
    ? dagensMønstring.forSent.map((x, i) => `${i + 1}. ${x}`).join("\n")
    : "Ingen endnu.";

  const vagthavendeText = dagensMønstring.vagthavende.length
    ? dagensMønstring.vagthavende.map((x, i) => `${i + 1}. ${x}`).join("\n")
    : "Ingen endnu.";

  return new EmbedBuilder()
    .setTitle("🚔 Vagtmønstring")
    .setDescription(
      `Hej <@&${POLITI_ROLE_ID}>\n\n` +
      `Der vil i dag være vagthold klokken **19:00**.\n\n` +
      `Vi håber på at se så mange som muligt.\n` +
      `Vi vil lige drøfte et par emner til starten.\n\n` +
      `📍 Vi mødes i mødelokalet på **Forum Drive Politigård**.\n\n` +

      `━━━━━━━━━━━━━━━\n\n` +

      `**Tilmeldte ✅**\n${tilmeldtText}\n\n` +
      `**For sent 🏃**\n${forSentText}\n\n` +
      `**Vagthavende 👮**\n${vagthavendeText}`
    )
    .setFooter({ text: "Københavns Politi" })
    .setTimestamp();
}

// Fjerner bruger fra alle lister
function fjernBrugerFraAlleLister(id) {
  dagensMønstring.tilmeldt = dagensMønstring.tilmeldt.filter(x => !x.includes(id));
  dagensMønstring.forSent = dagensMønstring.forSent.filter(x => !x.includes(id));
  dagensMønstring.vagthavende = dagensMønstring.vagthavende.filter(x => !x.includes(id));
}

// Når bot starter
client.once(Events.ClientReady, () => {
  console.log(`Bot er online som ${client.user.tag}`);

  // ⏰ KL 11 HVER DAG
  cron.schedule('0 11 * * *', async () => {
    dagensMønstring = {
      tilmeldt: [],
      forSent: [],
      vagthavende: []
    };

    const channel = await client.channels.fetch(CHANNEL_ID);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("tilmeld")
        .setLabel("Tilmeld ✅")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId("forsent")
        .setLabel("For sent 🏃")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("frameld")
        .setLabel("Frameld ❌")
        .setStyle(ButtonStyle.Danger),

      new ButtonBuilder()
        .setCustomId("vagthavende")
        .setLabel("Tilmeld som vagthavende")
        .setStyle(ButtonStyle.Primary)
    );

    await channel.send({
      embeds: [lavEmbed()],
      components: [row]
    });

    console.log("Vagtmønstring sendt");
  }, {
    timezone: "Europe/Copenhagen"
  });
});

// Når man trykker på knapper
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton()) return;

  const id = interaction.user.id;
  const mention = `<@${id}>`;

  if (interaction.customId === "tilmeld") {
    fjernBrugerFraAlleLister(id);
    dagensMønstring.tilmeldt.push(mention);
  }

  if (interaction.customId === "forsent") {
    fjernBrugerFraAlleLister(id);
    dagensMønstring.forSent.push(mention);
  }

  if (interaction.customId === "frameld") {
    fjernBrugerFraAlleLister(id);
  }

  if (interaction.customId === "vagthavende") {
    const member = await interaction.guild.members.fetch(id);

    if (!member.roles.cache.has(VAGTHAVENDE_ROLE_ID)) {
      return interaction.reply({
        content: "Du har ikke rollen Vagthavende.",
        ephemeral: true
      });
    }

    fjernBrugerFraAlleLister(id);
    dagensMønstring.vagthavende.push(mention);
  }

  await interaction.update({
    embeds: [lavEmbed()],
    components: interaction.message.components
  });
});

client.login(TOKEN);