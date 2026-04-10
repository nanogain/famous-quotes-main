import 'dotenv/config';

import express from 'express';
import mysql from 'mysql2/promise';
const app = express();
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

const pool = mysql.createPool({
    host: "co28d739i4m2sb7j.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "optcegkegx4zwale",
    password: "zd5n2ryce4v0w2eg",
    database: "p17ravaw5bv3n9cb",
    connectionLimit: 10,
    waitForConnections: true
});

// Home route: load authors AND categories from DB
app.get('/', async (req, res) => {
    const [authors] = await pool.query(
        `SELECT authorId, firstName, lastName FROM authors ORDER BY lastName`
    );
    const [categories] = await pool.query(
        `SELECT DISTINCT category FROM quotes WHERE category IS NOT NULL ORDER BY category`
    );
    res.render('home.ejs', { authors, categories });
});

// API: get author info by ID
app.get('/api/author/:author_Id', async (req, res) => {
    let authorId = req.params.author_Id;
    const [authorInfo] = await pool.query(
        `SELECT * FROM authors WHERE authorId = ?`, [authorId]
    );
    res.send(authorInfo);
});

// Search by keyword (min 3 chars enforced client-side & server-side)
app.get('/searchByKeyword', async (req, res) => {
    try {
        let keyword = req.query.keyword || '';
        let error = null;
        let rows = [];

        if (keyword.length < 3) {
            error = 'Keyword must be at least 3 characters.';
        } else {
            const [results] = await pool.query(
                `SELECT quote, firstName, lastName, authorId, likes
                 FROM quotes NATURAL JOIN authors
                 WHERE quote LIKE ?`,
                [`%${keyword}%`]
            );
            rows = results;
        }
        res.render('quotes.ejs', { rows, error, searchType: 'Keyword', searchTerm: keyword });
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).send('Database error!');
    }
});

// Search by author
app.get('/searchByAuthor', async (req, res) => {
    try {
        let authorId = req.query.authorId;
        const [rows] = await pool.query(
            `SELECT quote, firstName, lastName, authorId, likes
             FROM authors NATURAL JOIN quotes
             WHERE authorId = ?`,
            [authorId]
        );
        res.render('quotes.ejs', { rows, error: null, searchType: 'Author', searchTerm: '' });
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).send('Database error!');
    }
});

// Search by category
app.get('/searchByCategory', async (req, res) => {
    try {
        let category = req.query.category;
        const [rows] = await pool.query(
            `SELECT quote, firstName, lastName, authorId, likes
             FROM quotes NATURAL JOIN authors
             WHERE category = ?`,
            [category]
        );
        res.render('quotes.ejs', { rows, error: null, searchType: 'Category', searchTerm: category });
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).send('Database error!');
    }
});

// Search by likes range
app.get('/searchByLikes', async (req, res) => {
    try {
        let minLikes = parseInt(req.query.minLikes) || 0;
        let maxLikes = parseInt(req.query.maxLikes) || 999999;
        const [rows] = await pool.query(
            `SELECT quote, firstName, lastName, authorId, likes
             FROM quotes NATURAL JOIN authors
             WHERE likes BETWEEN ? AND ?
             ORDER BY likes DESC`,
            [minLikes, maxLikes]
        );
        res.render('quotes.ejs', { rows, error: null, searchType: 'Likes', searchTerm: `${minLikes} – ${maxLikes}` });
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).send('Database error!');
    }
});

app.get('/dbTest', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT CURDATE()');
        res.send(rows);
    } catch (err) {
        console.error('Database error:', err);
        res.status(500).send('Database error!');
    }
});

app.listen(3000, () => {
    console.log('Express server running on port 3000');
});
