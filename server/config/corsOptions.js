const corsOptions = {
    origin: 'http://localhost:5173',

    credentials: true,

    methods: [
        'GET',
        'POST',
        'PATCH',
        'PUT',
        'DELETE'
    ],

    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ]
};

module.exports = corsOptions;
