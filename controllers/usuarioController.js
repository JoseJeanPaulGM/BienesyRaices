import { check, validationResult } from 'express-validator'
import bcrypt from 'bcrypt'
import { generaJWT, generarId } from '../helpers/tokens.js'
import { emailRegistro, emailOlvidePassword } from '../helpers/email.js'
import Usuario from '../models/Usuario.js'

const formularioLogin = (req,res) =>{
    res.render('auth/login', {
        pagina: 'Iniciar Sesion',
        csrfToken: req.csrfToken()

    })
}

const authenticar = async (req,res) =>{
    //Validacopn
    await check('email').isEmail().withMessage('El Email es Obligatorio').run(req);
    await check('password').notEmpty().withMessage('El password es Obligatorio').run(req);

    let resultado = validationResult(req) 

    if(!resultado.isEmpty()){
        //Errores
        return res.render('auth/login' ,{
            pagina: 'Iniciar Sesion',
            csrfToken : req.csrfToken(),
            errores: resultado.array(),
        })
    }

    

    const { email, password } = req.body

    //COMPROBAR SI EL USUARIO EXISTE
    const usuario = await Usuario.findOne({where: {email}})
    if(!usuario){
        //Errores
        return res.render('auth/login' ,{
            pagina: 'Iniciar Sesion',
            csrfToken : req.csrfToken(),
            errores: [{msg: 'El usuario no Existe'}]
        })
    }

    //COMPROBAR SI EL USUARIO ESTA CONFIRMADO
    if(!usuario.confirmado){
        //Errores
        return res.render('auth/login' ,{
            pagina: 'Iniciar Sesion',
            csrfToken : req.csrfToken(),
            errores: [{msg: 'Tu cuenta no ha sido confirmado'}]
        })
    }

    //REVISAR EL PASSWORD
    if(!usuario.verificarPassowrd){
        return res.render('auth/login' ,{
            pagina: 'Iniciar Sesion',
            csrfToken : req.csrfToken(),
            errores: [{msg: 'El passowrd es incorrecto'}]
        })
    }

    // Autenticar al usuario

    const token = generaJWT({id: usuario.id, nombre: usuario.nombre})
    console.log(token)

    // Almacenar en un cookie

    return res.cookie('_token', token, {
        httpOnly: true,
        //secure: true,
        //sameSite: true
    }).redirect('/mis-propiedades')
}

const cerrarSesion = async (req, res) =>{

    return res.clearCookie('_token').status(200).redirect('/auth/login')
}

const formularioRegistro = (req,res) =>{
    console.log(req.csrfToken())
    res.render('auth/registro', {
        pagina: 'Crear Cuenta',
        csrfToken : req.csrfToken()
    })
}

const registrar = async (req, res) =>{
    //validacion
    await check('nombre').notEmpty().withMessage('El nombre no puede ir vacio').run(req);
    await check('email').isEmail().withMessage('El formato no es un email').run(req);
    await check('password').isLength({min: 6}).withMessage('El password debe ser de al menos 6 caracteres').run(req);
    await check('rePassword').equals(req.body.password).withMessage('El password no es igual').run(req);
    let resultado = validationResult(req)

    //res.json(resultado.array());
    //Verificar eque el resultado este vacio
    if(!resultado.isEmpty()){
        //Errores
        return res.render('auth/registro' ,{
            pagina: 'Crear cuenta',
            csrfToken : req.csrfToken(),
            errores: resultado.array(),
            usuario: {
                nombre: req.body.nombre,
                email: req.body.email
            }
        })
    }

    // Extraer datos
    const {nombre, email, password} = req.body

    //Verificar que el usaruio no este duplicado
    const existeUsuario = await Usuario.findOne({where : { email } })

    if(existeUsuario){
        return res.render('auth/registro' ,{
            pagina: 'Crear cuenta',
            csrfToken : req.csrfToken(),
            errores: [{
                msg: 'El usuario ya esta registrado'
            }],
            usuario: {
                nombre: req.body.nombre,
                email: req.body.email
            }
        })
    }

   //Almacenar un usuario
    const usuario = await Usuario.create({
        nombre,
        email,
        password,
        token: generarId()
    })

    //Envia Email de confirmacion
    emailRegistro({
        nombre: usuario.nombre,
        email: usuario.email,
        token: usuario.token
    })

   //Mostrar mensaje de confirmacion
    res.render('template/mensaje',{
        pagina: 'Cuenta Creada Correctamente',
        mensaje: 'Hemos enviado un Email de Confirmacion, presiona en el enlace'
    } )
}

//Funcion que comprueba una cuenta
const confirmar = async (req, res) => {
    const { token } = req.params
    console.log(token)

    //Verificar si el token es valido
    const usuario = await Usuario.findOne({where: {token}})
    if(!usuario){
        return res.render('auth/confirmar-cuenta',{
            pagina: 'Error al confirmar tu cuenta',
            mensaje: 'Hubo un error al confirmar tu cuenta, intenta denuevo',
            error: true
        })
    }

    //Confirmar la cuenta
    usuario.token = null;
    usuario.confirmado = true;
    await usuario.save();

    res.render('auth/confirmar-cuenta',{
        pagina: 'Cuenta Confirmada',
        mensaje: 'La cuenta se confirmo Correctamente'
    })
}

const formularioOlvidePassword = (req,res) =>{
    res.render('auth/olvide-password', {
        pagina: 'Recupera tu Acceso a Bienes Raices',
        csrfToken : req.csrfToken()
    })
}

const resetPassword = async (req,res) =>{
    //Validacion
    await check('email').isEmail().withMessage('El formato no es un email').run(req);
    
    let resultado = validationResult(req)

    //Verificar eque el resultado este vacio
    if(!resultado.isEmpty()){
        //Errores
        return res.render('auth/olvide-password' ,{
            pagina: 'Crear cuenta',
            csrfToken : req.csrfToken(),
            errores: resultado.array()
        })
    }
    //Buscar al usuario
    const { email } = req.body
    const usuario = await Usuario.findOne({ where: { email }})

    if(!usuario){
        return res.render('auth/olvide-password' ,{
            pagina: 'Crear cuenta',
            csrfToken : req.csrfToken(),
            errores: [{msg: 'El Email no Pertenece a ningun usuario'}]
        })
    }

    //Generar un token y enviar un email
    usuario.token = generarId();

    await usuario.save();

    //Enviar un email
    emailOlvidePassword({
        email: usuario.email,
        nombre: usuario.nombre,
        token: usuario.token
    })

    //Renderizar un mensaje
    res.render('template/mensaje',{
        pagina: 'Restablece tu Password',
        mensaje: 'Hemos enviado un email con las instrucciones'
    } )
}

const comprobarToken = async (req,res) => {
    const { token } = req.params;
    const usuario = await Usuario.findOne({where: { token }})
    if(!usuario){
        return res.render('auth/confirmar-cuenta',{
            pagina: 'Restablece tu Password',
            mensaje: 'Hubo un error al validar tu informacion, intenta denuevo',
            error: true
        })
    }
    //MOSTRAR FORMULARIO PARA MODIFICAR EL PASSWORD
    res.render('auth/reset-password', {
        pagina: 'Restablece Tu Password',
        csrfToken : req.csrfToken()
    })
}

const nuevoPassword = async (req,res) =>{
    //validar el password
    await check('password').isLength({min: 6}).withMessage('El password debe ser de al menos 6 caracteres').run(req);
    let resultado = validationResult(req)
    if(!resultado.isEmpty()){
        return res.render('auth/reset-password',{
            pagina: 'Restablece Tu Password',
            csrfToken : req.csrfToken(),
            errores: resultado.array()
        })
    }
    
    const { token } = req.params
    const { password } = req.body;

    //Identificar el nuevo passowrd
    
    const usuario = await Usuario.findOne({where: { token }})

    //Hasear el nuevo passowrd

    const salt = await bcrypt.genSalt(10)
    usuario.password = await bcrypt.hash( password, salt );
    usuario.token = null;

    await usuario.save();

    res.render('auth/confirmar-cuenta',{
        pagina: 'Password Restablecido',
        mensaje: 'El password se guardo correctamente'
    })
}

export {
    formularioLogin,
    authenticar,
    cerrarSesion,
    formularioRegistro,
    confirmar,
    registrar,
    formularioOlvidePassword,
    resetPassword,
    comprobarToken,
    nuevoPassword
}