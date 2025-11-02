import { DataTypes } from 'sequelize'
import db from '../config/bd.js'

const Categoria = db.define('categoria',{
    nombre:{
        type: DataTypes.STRING(30),
        allowNull: false
    }
});

export default Categoria