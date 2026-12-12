package com.speakword.app

data class Verse(
    val ref: String,
    val text: String,
    val question: String,
    val options: List<String>,
    val answer: Int
)

object Verses {
    val all = listOf(
        Verse(
            "John 3:16",
            "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
            "What does John 3:16 say God gave?",
            listOf("His only begotten Son", "The Law of Moses", "Rain from heaven"),
            0
        ),
        Verse(
            "Psalm 23:1",
            "The LORD is my shepherd; I shall not want.",
            "In Psalm 23:1, the LORD is compared to what?",
            listOf("A fortress", "A shepherd", "A river"),
            1
        ),
        Verse(
            "Philippians 4:13",
            "I can do all things through Christ which strengtheneth me.",
            "According to Philippians 4:13, through whom can we do all things?",
            listOf("Ourselves", "The church", "Christ"),
            2
        ),
        Verse(
            "Proverbs 3:5",
            "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
            "Proverbs 3:5 says not to lean on what?",
            listOf("Your own understanding", "Your friends", "Riches"),
            0
        ),
        Verse(
            "Romans 8:28",
            "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
            "Romans 8:28 says all things work together for good to whom?",
            listOf("Everyone on earth", "Them that love God", "The apostles only"),
            1
        ),
        Verse(
            "Isaiah 41:10",
            "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.",
            "Isaiah 41:10 begins with which command?",
            listOf("Go ye therefore", "Fear thou not", "Be strong"),
            1
        ),
        Verse(
            "Matthew 6:33",
            "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.",
            "Matthew 6:33 says to seek FIRST what?",
            listOf("The kingdom of God", "Your daily bread", "Wisdom"),
            0
        ),
        Verse(
            "Psalm 119:105",
            "Thy word is a lamp unto my feet, and a light unto my path.",
            "In Psalm 119:105, God's word is called a what?",
            listOf("Sword", "Shield", "Lamp"),
            2
        ),
        Verse(
            "Joshua 1:9",
            "Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.",
            "Joshua 1:9 repeats which phrase in various forms?",
            listOf("Be strong", "Give thanks", "Praise the LORD"),
            0
        ),
        Verse(
            "Jeremiah 29:11",
            "For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.",
            "Jeremiah 29:11 describes God's thoughts toward you as thoughts of what?",
            listOf("Judgment", "Peace", "Mystery"),
            1
        )
    )
}
