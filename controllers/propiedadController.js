import { unlink } from 'node:fs/promises'
import { validationResult } from 'express-validator'
import { Precio, Categoria, Propiedad, Mensaje, Usuario } from '../models/index.js'
import { esVendedor, formatearFecha  } from '../helpers/index.js'



const admin = async (req, res) =>{

    //Leer QueryString

    const{ pagina: paginaActual } = req.query
    console.log(paginaActual)
    const expresion = /^[1-9]$/

    if(!expresion.test(paginaActual)){
        //console.log("Estoyllegando aqui")
        return res.redirect('/mis-propiedades?pagina=1')
    }


    try{
        const { id } = req.usuario

        const limit = 3
        const offset =((paginaActual * limit)-limit)

        const [propiedades, total] = await Promise.all([
            Propiedad.findAll({
                limit,
                offset,
                where:{
                    usuarioId : id
                },
                include: [
                    { model: Categoria, as: 'categoria' },
                    { model: Precio, as: 'precio'},
                    { model: Mensaje, as: 'mensajes'}
                ]
            }),
            Propiedad.count({
                where:{
                    usuarioId:id
                }
            })
        ])
    
        res.render('propiedades/admin', {
            pagina: 'Mis Propiedades',
            propiedades,
            csrfToken: req.csrfToken(),
            paginas: Math.ceil(total/limit),
            paginaActual: Number(paginaActual),
            total,
            offset,
            limit
        })
    }catch(error){
        console.log(error)
    }    
}

//FORMULARIO PARA CREAR UNA NUEVA PROPIEDAD
const crear = async (req,res) =>{
    //CONSULTAR MODELO DE PRECIO Y CATEGORIAS
    const [categorias, precios] = await Promise.all([
        Categoria.findAll(),
        Precio.findAll()
    ])
    res.render('propiedades/crear', {
        pagina: 'Crear Propiedad',
        csrfToken: req.csrfToken(),
        categorias,
        precios,
        datos: {}
    })
}

const guardar = async (req,res) =>{
    //VALIODACION 
    let resultado = validationResult(req)

    if(!resultado.isEmpty()){

        const [categorias, precios] = await Promise.all([
            Categoria.findAll(),
            Precio.findAll()
        ])

        return res.render('propiedades/crear', {
            pagina: 'Crear Propiedad',
            csrfToken: req.csrfToken(),
            categorias,
            precios,
            errores: resultado.array(),
            datos: req.body
        })
    }

    const { titulo, descripcion, habitaciones, estacionamiento, wc, calle, lat, lng, precio: precioId , categoria: categoriaId } = req.body
    const {id: usuarioId } = req.usuario
    //CREAR UN REGISTRO
    try {
        const propiedadGuardada = await Propiedad.create({
            titulo,
            descripcion,
            habitaciones,
            estacionamiento,
            wc,
            calle,
            lat,
            lng,
            precioId,
            categoriaId,
            usuarioId,
            imagen: ''
        })

        const { id } = propiedadGuardada

        res.redirect(`/propiedades/agregar-imagen/${id}`)

    } catch (error) {
        console.log(error)
    }
}

const agregarImagen = async (req,res) =>{

    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){
        return res.redirect('/mis-propiedades')
    }

    //Validar que la propiedad no este publicada
    if(propiedad.publicado){
        return res.redirect('/mis-propiedades')
    }
    //validar qe la propiedad pertence a quien lo crea
    if( req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    res.render('propiedades/agregar-imagen',{
        pagina: `Agregar Imagen: ${propiedad.titulo}`,
        propiedad,
        csrfToken: req.csrfToken()
    })
}

const almacenarImagen = async (req,res,next) =>{

    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){
        return res.redirect('/mis-propiedades')
    }

    //Validar que la propiedad no este publicada
    if(propiedad.publicado){
        return res.redirect('/mis-propiedades')
    }
    //validar qe la propiedad pertence a quien lo crea
    if( req.propiedad){
        return res.redirect('/mis-propiedades')
    }

    try {
        console.log(req.file)
        //Almacenar la imagen y publicar propiedad

        propiedad.imagen = req.file.filename
        propiedad.publicado = 1
        await propiedad.save()

        next()

    } catch (error) {
        
    }
}

const editar = async (req,res) => {

    const { id } = req.params

    //validar que la proiedad exista 

    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){
        return res.redirect('/mis-propiedades')
    }

    // Revisar que quien visita la URL, es quien creo la propiedad

    if(req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    const [categorias, precios] = await Promise.all([
        Categoria.findAll(),
        Precio.findAll()
    ])
    res.render('propiedades/editar', {
        pagina: `Editar Propiedad: ${propiedad.titulo}`,
        csrfToken: req.csrfToken(),
        categorias,
        precios,
        datos: propiedad
    })
}

const guardarCambios = async (req,res) =>{

    
    let resultado = validationResult(req)

    if(!resultado.isEmpty()){

        const [categorias, precios] = await Promise.all([
            Categoria.findAll(),
            Precio.findAll()
        ])

        return res.render('propiedades/editar', {
            pagina: 'Editar Propiedad',
            csrfToken: req.csrfToken(),
            categorias,
            precios,
            errores: resultado.array(),
            datos: req.body
            
        })
    }
    
    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){   
        return res.redirect('/mis-propiedades')
    }

    //validar qe la propiedad pertence a quien lo crea
    if( req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    //Reescribir el objeto y actualizarlo
    try {
        const { titulo, descripcion, habitaciones, estacionamiento, wc, calle, lat, lng, precio: precioId , categoria: categoriaId } = req.body
        propiedad.set({
            titulo,
            descripcion,
            habitaciones,
            estacionamiento,
            wc,
            calle,
            lat,
            lng,
            precioId,
            categoriaId
        })

        await propiedad.save()

        return res.redirect('/mis-propiedades')

    } catch (error) {
        console.log(error)
    }
}

const eliminar = async (req,res) =>{
    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){   
        return res.redirect('/mis-propiedades')
    }

    //validar qe la propiedad pertence a quien lo crea
    if( req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    //Eliminar la imagen
    await unlink(`public/uploads/${propiedad.imagen}`) 

    console.log('Se elimino la imagen')

    //Eliminar la propiedad
    await propiedad.destroy()

    res.redirect('/mis-propiedades')
}

//Modficica el estado de la propiedad

const cambiarEstado = async (req,res)=> {
    
    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id)

    if(!propiedad){   
        return res.redirect('/mis-propiedades')
    }

    //validar qe la propiedad pertence a quien lo crea
    if( req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    // Actualizar
    propiedad.publicado = !propiedad.publicado

    await propiedad.save()

    res.json({
        resultado: true
    })
}


const mostrarPropiedad = async (req,res) =>{

    const {id} = req.params
    //Comprobar que la propiedad exista

    //const propiedad = await Propiedad.findByPk(id)}

    const propiedad = await Propiedad.findOne({
        where:{
            id : id
        },
        include: [
            { model: Categoria, as: 'categoria' },
            { model: Precio, as: 'precio'}
        ]
    })

    if(!propiedad || !propiedad.publicado){
        return res.redirect('/404')
    }


    res.render('propiedades/mostrar',{
        propiedad,
        pagina: propiedad.titulo,
        csrfToken: req.csrfToken(),
        usuario: req.usuario,
        esVendedor: esVendedor(req.usuario?.id, propiedad.usuarioId)
    })
}

const enviarMensaje = async (req,res) =>{
    const {id} = req.params

    //Comprobar que la propiedad exista

    //const propiedad = await Propiedad.findByPk(id)}

    const propiedad = await Propiedad.findOne({
        where:{
            id : id
        },
        include: [
            { model: Categoria, as: 'categoria' },
            { model: Precio, as: 'precio'}
        ]
    })

    if(!propiedad){
        return res.redirect('/404')
    }

    // Rederizar los errores

    let resultado = validationResult(req)

    if(!resultado.isEmpty()){
        return res.render('propiedades/mostrar',{
            propiedad,
            pagina: propiedad.titulo,
            csrfToken: req.csrfToken(),
            usuario: req.usuario,
            esVendedor: esVendedor(req.usuario?.id, propiedad.usuarioId),
            errores: resultado.array()
        })  
    }

    const {mensaje: nombre} =req.body
    const {id: propiedadId} = req.params
    const {id: usuarioId}  = req.usuario
    
    // Almacenar los mensajes
    await Mensaje.create({
        nombre,
        propiedadId,
        usuarioId
    })

    res.render('propiedades/mostrar',{
        propiedad,
        pagina: propiedad.titulo,
        csrfToken: req.csrfToken(),
        usuario: req.usuario,
        esVendedor: esVendedor(req.usuario?.id, propiedad.usuarioId),
        enviado: true
    })
}

//Leer Mensajes Recibidos

const verMensajes = async (req,res)=>{

    const{ id } = req.params

    //Validar que la propiedad exista
    const propiedad = await Propiedad.findByPk(id,{
        include: [
            { model: Mensaje, as: 'mensajes',
                include: [
                    {model: Usuario.scope('eliminarPassword'), as: 'usuario'}
                ]    
            },
        ],
    })

    if(!propiedad){   
        return res.redirect('/mis-propiedades')
    }

    //validar qe la propiedad pertence a quien lo crea
    if( req.usuario.id.toString() !== propiedad.usuarioId.toString()){
        return res.redirect('/mis-propiedades')
    }

    res.render('propiedades/mensajes',{
        pagina: 'Mensajes',
        mensaje: propiedad.mensajes,
        formatearFecha
    })
}
export { 
    admin,
    crear,
    guardar,
    agregarImagen,
    almacenarImagen,
    editar,
    guardarCambios,
    eliminar,
    cambiarEstado,
    mostrarPropiedad,
    enviarMensaje,
    verMensajes
}