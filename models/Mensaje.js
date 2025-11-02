import { DataTypes } from 'sequelize'
import db from '../config/bd.js'

const Mensaje = db.define('mensaje',{
    nombre:{
        type: DataTypes.STRING(200),
        allowNull: false
    }
});

export default Mensaje