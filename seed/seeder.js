import { exit } from 'node:process'
import categorias from "./categiorias.js";
import precios from './precios.js';
import usuarios from './usuarios.js';
import db from "../config/bd.js"
import { Categoria, Precio, Usuario } from '../models/index.js'

const importarDatos = async () =>{
    try{
        //Autenticar
        await db.authenticate()

        //Generar las Columnas
        await db.sync()

        //Insertar Datos
        await Promise.all([
            Categoria.bulkCreate(categorias),
            Precio.bulkCreate(precios),
            Usuario.bulkCreate(usuarios)
        ])
        console.log('Datos Importados Correctamente')
        exit()

    } catch (error){
        console.log(error)
        exit(1)
    } 
}

const eliminarDatos = async () =>{
    try {
        //limpia las tablas de la base de datos, declaras
        /* 
        await Promise.all([
            Categoria.destroy({where:{},truncate: true}),
            Precio.destroy({where:{},truncate: true})
        ])
        */

        //limpia todo la base de datos
        await db.sync({force:true})

        console.log('Datos Eliminados Correctamente')
        exit()
    } catch (error) {
        console.log(error)
        exit(1)
    }
}

if(process.argv[2] === "-i"){
    importarDatos();
}
if(process.argv[2] === "-e"){
    eliminarDatos();
}
