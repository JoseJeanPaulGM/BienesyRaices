import express from 'express' 
import csrf from 'csurf'
import cookieParser from 'cookie-parser'
import usuarioRoutes from './routes/usuarioRoutes.js'
import propiedadesRoutes from './routes/propiedadesRoutes.js'
import appRouter from './routes/appRoutes.js'
import apiRouter from './routes/apiRoutes.js'
import db from './config/bd.js'

//crear la app
const app = express()

//Habilitar lectura de datos de formularios
app.use( express.urlencoded({extended: true}) )

//Habilitar cookieParser
app.use( cookieParser() )

//Habilidtar CSRF
app.use( csrf({cookie:true}))

//Conexion a la base de datos
try{
    await db.authenticate();
    db.sync();
    console.log('Conexion Correcta a la Base de Datos')
} catch (error){
    console.log(error)
}

//Habilitar Pug
app.set('view engine', 'pug')
app.set('views','./views')

// Carpeta Publica
app.use( express.static('public'))

//Routing 
app.use('/',appRouter)
app.use('/auth', usuarioRoutes)
app.use('/', propiedadesRoutes)
app.use('/api',apiRouter)

//Definir un puerto y arrancar el proyecto
const port = process.env.PORT || 3000;
app.listen(port, ()=>{
    console.log(`El servidor esta funcionando en el puerto ${port}`)
});
