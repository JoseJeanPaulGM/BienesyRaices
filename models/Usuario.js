import { DataTypes } from "sequelize";
import bcrypt from 'bcrypt'
import db from '../config/bd.js';

const Usuario = db.define('usuarios', {
    nombre: {
        //EL STRING SERIA COMO UN VARCHAR
        type: DataTypes.STRING,
        //EL ALLOWNULL ES COMO UN NOT-NULL OSEA NO ACEPTA CAMPOS NULOS
        allowNull: false
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // si solo tienes un atributo puedes dejarlo en un solo linea
    token: DataTypes.STRING,
    confirmado: DataTypes.BOOLEAN
}, {
    hooks: {
        beforeCreate: async function(usuario) {
            const salt = await bcrypt.genSalt(10)
            usuario.password = await bcrypt.hash( usuario.password, salt );
        }
    },
    scopes:{
        eliminarPassword:{
            attributes: {
                exclude: ['password','token','confirmado','createdAt','updatedAt']
            }
        }
    }
})

//Metodos Personaliszados

Usuario.prototype.verificarPassowrd = function(password){
    return bcrypt.compareSync(password, this.password);
}

export default Usuario