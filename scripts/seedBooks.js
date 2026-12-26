const mongoose = require("mongoose");
require("dotenv").config();
const Book = require("../models/book");

const books = [
 {title:"Clean Code",author:"Robert C. Martin",category:"Software Engineering",isbn:"9780132350884",description:"A handbook of agile software craftsmanship.",coverImage:"https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg",totalCopies:5,quantity:5},
 {title:"The Pragmatic Programmer",author:"Andrew Hunt",category:"Software Engineering",isbn:"9780201616224",description:"Your journey to mastery.",coverImage:"https://covers.openlibrary.org/b/isbn/9780201616224-L.jpg",totalCopies:4,quantity:4},
 {title:"Introduction to Algorithms",author:"Thomas H. Cormen",category:"Data Structures and Algorithms",isbn:"9780262033848",description:"Comprehensive algorithms textbook.",coverImage:"https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg",totalCopies:6,quantity:6},
 {title:"Artificial Intelligence: A Modern Approach",author:"Stuart Russell",category:"Artificial Intelligence",isbn:"9780134610993",description:"Leading AI textbook.",coverImage:"https://covers.openlibrary.org/b/isbn/9780134610993-L.jpg",totalCopies:3,quantity:3},
 {title:"Python Crash Course",author:"Eric Matthes",category:"Programming",isbn:"9781593279288",description:"Hands-on Python.",coverImage:"https://covers.openlibrary.org/b/isbn/9781593279288-L.jpg",totalCopies:7,quantity:7},
 {title:"Java: The Complete Reference",author:"Herbert Schildt",category:"Programming",isbn:"9781260440232",description:"Comprehensive Java.",coverImage:"https://covers.openlibrary.org/b/isbn/9781260440232-L.jpg",totalCopies:5,quantity:5},
 {title:"Eloquent JavaScript",author:"Marijn Haverbeke",category:"Web Development",isbn:"9781593279509",description:"Modern JS.",coverImage:"https://covers.openlibrary.org/b/isbn/9781593279509-L.jpg",totalCopies:4,quantity:4},
 {title:"You Don't Know JS",author:"Kyle Simpson",category:"Web Development",isbn:"9781491904244",description:"Deep JS.",coverImage:"https://covers.openlibrary.org/b/isbn/9781491904244-L.jpg",totalCopies:3,quantity:3},
 {title:"Database System Concepts",author:"Abraham Silberschatz",category:"Database Management",isbn:"9780078022159",description:"DB concepts.",coverImage:"https://covers.openlibrary.org/b/isbn/9780078022159-L.jpg",totalCopies:4,quantity:4},
 {title:"Designing Data-Intensive Applications",author:"Martin Kleppmann",category:"Database Management",isbn:"9781449373320",description:"Data systems.",coverImage:"https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg",totalCopies:3,quantity:3},
 {title:"Computer Networking: A Top-Down Approach",author:"James Kurose",category:"Computer Science",isbn:"9780133594140",description:"Networking.",coverImage:"https://covers.openlibrary.org/b/isbn/9780133594140-L.jpg",totalCopies:4,quantity:4},
 {title:"Operating System Concepts",author:"Abraham Silberschatz",category:"Computer Science",isbn:"9781118063330",description:"OS concepts.",coverImage:"https://covers.openlibrary.org/b/isbn/9781118063330-L.jpg",totalCopies:4,quantity:4},
 {title:"Structure and Interpretation of Computer Programs",author:"Harold Abelson",category:"Computer Science",isbn:"9780262510875",description:"SICP.",coverImage:"https://covers.openlibrary.org/b/isbn/9780262510875-L.jpg",totalCopies:2,quantity:2},
 {title:"Deep Learning",author:"Ian Goodfellow",category:"Artificial Intelligence",isbn:"9780262035613",description:"Deep learning.",coverImage:"https://covers.openlibrary.org/b/isbn/9780262035613-L.jpg",totalCopies:3,quantity:3},
 {title:"Hands-On Machine Learning",author:"Aurelien Geron",category:"Artificial Intelligence",isbn:"9781492032649",description:"ML with Python.",coverImage:"https://covers.openlibrary.org/b/isbn/9781492032649-L.jpg",totalCopies:4,quantity:4},
 {title:"The Mythical Man-Month",author:"Frederick Brooks",category:"Software Engineering",isbn:"9780201835953",description:"Software engineering essays.",coverImage:"https://covers.openlibrary.org/b/isbn/9780201835953-L.jpg",totalCopies:2,quantity:2},
 {title:"Refactoring",author:"Martin Fowler",category:"Software Engineering",isbn:"9780201485677",description:"Improving design.",coverImage:"https://covers.openlibrary.org/b/isbn/9780201485677-L.jpg",totalCopies:3,quantity:3},
 {title:"Atomic Habits",author:"James Clear",category:"Self-development",isbn:"9780735211292",description:"Habits.",coverImage:"https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg",totalCopies:6,quantity:6},
 {title:"Deep Work",author:"Cal Newport",category:"Self-development",isbn:"9781455586691",description:"Focus.",coverImage:"https://covers.openlibrary.org/b/isbn/9781455586691-L.jpg",totalCopies:4,quantity:4},
 {title:"1984",author:"George Orwell",category:"Fiction",isbn:"9780451524935",description:"Dystopian.",coverImage:"https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",totalCopies:5,quantity:5},
 {title:"To Kill a Mockingbird",author:"Harper Lee",category:"Fiction",isbn:"9780061120084",description:"Classic.",coverImage:"https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg",totalCopies:4,quantity:4},
 {title:"The Hobbit",author:"J.R.R. Tolkien",category:"Fiction",isbn:"9780547928227",description:"Fantasy.",coverImage:"https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg",totalCopies:5,quantity:5},
 {title:"A Brief History of Time",author:"Stephen Hawking",category:"Science",isbn:"9780553380163",description:"Cosmology.",coverImage:"https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg",totalCopies:3,quantity:3},
 {title:"The Selfish Gene",author:"Richard Dawkins",category:"Science",isbn:"9780198788607",description:"Evolution.",coverImage:"https://covers.openlibrary.org/b/isbn/9780198788607-L.jpg",totalCopies:3,quantity:3},
 {title:"Cracking the Coding Interview",author:"Gayle Laakmann McDowell",category:"Data Structures and Algorithms",isbn:"9780984782857",description:"Interview prep.",coverImage:"https://covers.openlibrary.org/b/isbn/9780984782857-L.jpg",totalCopies:6,quantity:6},
 {title:"Grokking Algorithms",author:"Aditya Bhargava",category:"Data Structures and Algorithms",isbn:"9781617292231",description:"Algorithms illustrated.",coverImage:"https://covers.openlibrary.org/b/isbn/9781617292231-L.jpg",totalCopies:4,quantity:4},
 {title:"Learning React",author:"Alex Banks",category:"Web Development",isbn:"9781491954621",description:"React.",coverImage:"https://covers.openlibrary.org/b/isbn/9781491954621-L.jpg",totalCopies:4,quantity:4},
 {title:"Node.js Design Patterns",author:"Mario Casciaro",category:"Web Development",isbn:"9781839214110",description:"Node patterns.",coverImage:"https://covers.openlibrary.org/b/isbn/9781839214110-L.jpg",totalCopies:3,quantity:3},
 {title:"MongoDB: The Definitive Guide",author:"Kristina Chodorow",category:"Database Management",isbn:"9781449344689",description:"MongoDB.",coverImage:"https://covers.openlibrary.org/b/isbn/9781449344689-L.jpg",totalCopies:3,quantity:3},
 {title:"The Art of Computer Programming",author:"Donald Knuth",category:"Computer Science",isbn:"9780201896831",description:"Classic CS.",coverImage:"https://covers.openlibrary.org/b/isbn/9780201896831-L.jpg",totalCopies:2,quantity:2}
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  for (const b of books) {
    await Book.updateOne({ title: b.title }, { $setOnInsert: { ...b, publishedYear: 2020 } }, { upsert: true });
  }
  console.log("Seeded", books.length, "books");
  await mongoose.disconnect();
}
run().catch(e=>{console.error(e);process.exit(1);});
