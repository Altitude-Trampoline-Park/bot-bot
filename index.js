import express from "express";
import bodyParser from "body-parser";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(bodyParser.json());

const TOKEN = process.env.TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("Webhook verificado");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

app.post("/webhook", (req, res) => {
  const entry = req.body.entry?.[0];
  const changes = entry?.changes?.[0];
  const value = changes?.value;
  const messages = value?.messages;

  if (messages) {
    const from = messages[0].from;
    const type = messages[0].type;

    if (type === "text") {
      enviarBotones(from);
    } else if (type === "interactive") {
      const buttonReply = messages[0].interactive?.button_reply;
      if (buttonReply) {
        if (buttonReply.id === "btn1") {
          enviarMensajeTexto(from, "Elegiste ver horarios.");
        } else if (buttonReply.id === "btn2") {
          enviarMensajeTexto(from, "Elegiste reservar turno.");
        }
      }
    }
  }

  res.sendStatus(200);
});

function enviarBotones(to) {
  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

  const data = {
    messaging_product: "whatsapp",
    to: to,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: "¿Qué querés hacer?" },
      action: {
        buttons: [
          { type: "reply", reply: { id: "btn1", title: "Ver horarios" } },
          { type: "reply", reply: { id: "btn2", title: "Reservar turno" } }
        ]
      }
    }
  };

  fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
    .then(res => res.json())
    .then(json => console.log("Respuesta de WhatsApp:", json))
    .catch(err => console.error(err));
}

function enviarMensajeTexto(to, text) {
  const url = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`;

  const data = {
    messaging_product: "whatsapp",
    to: to,
    type: "text",
    text: { body: text }
  };

  fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
    .then(res => res.json())
    .then(json => console.log("Respuesta de WhatsApp:", json))
    .catch(err => console.error(err));
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Servidor escuchando en puerto ${port}`);
});
