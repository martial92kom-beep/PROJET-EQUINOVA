const generateButton =
document.getElementById(
    "generateButton"
);

generateButton.addEventListener(
    "click",
    generateQR
);

function generateQR()
{
    const conversation =

`CONVERSATION TRANSFÉRÉE

Utilisateur :
Bonjour.

Chatbot :
Comment puis-je vous aider ?

Utilisateur :
Où se trouve la bibliothèque ?

Chatbot :
La bibliothèque Morisset est située
au centre du campus.

Fin de la conversation.`;

    const encodedConversation =
        encodeURIComponent(
            conversation
        );

    const url =
        "https://thomasvm27.github.io/chatbot-conversation/?conversation="
        + encodedConversation;

    QRCode.toCanvas(
        document.getElementById(
            "qrCanvas"
        ),
        url,
        {
            width:300
        },
        function(error)
        {
            if(error)
            {
                console.error(error);
            }
        }
    );
}