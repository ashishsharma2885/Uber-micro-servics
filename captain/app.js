const dotenv = require('dotenv')
dotenv.config()
const express = require('express');
const app = express()
const morgan = require('morgan');
const router = require('./routes/captain.routes');
const cookieParser = require('cookie-parser');
const connect = require('./db/db')
const rabbitMq = require("./service/rabbit")

rabbitMq.connect()
connect()

app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use(cookieParser())

app.use('/', router)

module.exports = app