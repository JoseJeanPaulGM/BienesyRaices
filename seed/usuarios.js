import bcrypt from 'bcrypt'

const usuarios = [
    {
        nombre: 'Alexandro Velasquez',
        email: 'alexandrovelasquez84@gmail.com',
        confirmado: 1,
        password: bcrypt.hashSync('alex201QW',10)
    }
]

export default usuarios