import React, { useState, useRef, useEffect } from 'react';
import './ChatWidget.css';
import avatar from '../assets/avatar.png';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');
  const [productName, setProductName] = useState('');
  const [response, setResponse] = useState(null);
  const [skinType, setSkinType] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const sessionRef = useRef(null);
  const sendingRef = useRef(false);
  const chatScrollRef = useRef(null);

useEffect(() => {
  if (chatScrollRef.current) {
    chatScrollRef.current.scrollTop =
      chatScrollRef.current.scrollHeight;
  }
}, [chatHistory, chatLoading, currentPage, open]);

  const handleInputChange = (e) => setProductName(e.target.value);

  const handleSubmit = async () => {
    if (productName.trim() === '') return;

    try {
      const res = await fetch(`/product/${encodeURIComponent(productName)}`, { method: 'GET' });
      const text = await res.text();

      if (!res.ok) {
        console.error("❌ Erreur HTTP :", res.status, text);
        setResponse({ error: "Produit non trouvé ou serveur inaccessible." });
        return;
      }

      try {
        const data = JSON.parse(text);
        setResponse(data);
      } catch (parseError) {
        console.error("❌ Réponse non JSON :", text);
        setResponse({ error: "Réponse serveur invalide." });
      }
    } catch (fetchError) {
      console.error("❌ Erreur de requête JS :", fetchError);
      setResponse({ error: "Erreur réseau ou serveur inaccessible." });
    }
  };

  const handleOptionClick = (option) => {
    setCurrentPage(option);
    setResponse(null);
    setProductName('');
    setSkinType(null);

    if (option === 'motivation') {
      const messages = [
        "🌸 Tu es belle comme tu es 💖 Prends soin de ta peau avec amour ✨",
        "💪 Tu fais déjà de ton mieux, chaque geste compte 🧴✨",
        "🌞 Garde confiance en toi, ta peau mérite le meilleur 💕",
        "💧 Bois de l’eau, repose-toi, et surtout aime-toi 🫶",
        "🌿 Tu brilles de l’intérieur ✨ continue à t’épanouir 🌼"
      ];
      const random = messages[Math.floor(Math.random() * messages.length)];
      setResponse({ motivation: random });
    }
  };
  const sendAIMessage = async (event) => {
  event.preventDefault();

  const message = chatMessage.trim();

  if (!message || sendingRef.current) return;

  sendingRef.current = true;
  setChatLoading(true);
  setChatMessage('');

  setChatHistory(prev => [
    ...prev,
    { role: 'user', text: message }
  ]);

  try {
    // Create a session only when needed.
    if (!sessionRef.current) {
      const sessionResponse = await fetch('/sessions', {
        method: 'POST'
      });

      if (!sessionResponse.ok) {
        throw new Error('Session indisponible');
      }

      const sessionData = await sessionResponse.json();

      sessionRef.current = sessionData.session_id;
    }

    // Send the message to our V2 intelligence engine.
    const res = await fetch('/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message,
        session_id: sessionRef.current
      })
    });

    if (res.status === 404) {
      sessionRef.current = null;

      throw new Error(
        'Session expirée. Renvoie ton message pour commencer une nouvelle conversation.'
      );
    }

    if (!res.ok) {
      throw new Error(`Erreur HTTP : ${res.status}`);
    }

    const data = await res.json();

    setChatHistory(prev => [
      ...prev,
      {
        role: 'assistant',
        text: data.answer,
        products: data.products || [],
       routine: data,
       comparison: data,
       notes: data.notes || [],
       intent: data.intent
      }
    ]);

  } catch (error) {
    console.error('GlowCare AI:', error);

    setChatHistory(prev => [
      ...prev,
      {
        role: 'assistant',
        text: error.message.startsWith('Session expirée')
          ? error.message
          : 'Je suis momentanément indisponible. Réessaie dans un instant. 🌸'
      }
    ]);

  } finally {
    sendingRef.current = false;
    setChatLoading(false);
  }
};

  const handleCloseSubpage = () => {
    setCurrentPage('home');
    setResponse(null);
    setProductName('');
    setSkinType(null);
  };

  const getRoutineForSkinType = (type) => {
    const base = {
      'sèche': [
        { nom: "Gel nettoyant hydratant", moment: "matin et soir", frequence: "tous les jours" },
        { nom: "Sérum à l’acide hyaluronique", moment: "matin", frequence: "tous les jours" },
        { nom: "Crème nourrissante", moment: "soir", frequence: "tous les jours" },
        { nom: "Masque hydratant", moment: "soir", frequence: "2 fois / semaine" }
      ],
      'grasse': [
        { nom: "Gel nettoyant purifiant", moment: "matin et soir", frequence: "tous les jours" },
        { nom: "Toner sans alcool", moment: "matin", frequence: "tous les jours" },
        { nom: "Crème hydratante légère", moment: "soir", frequence: "tous les jours" },
        { nom: "Exfoliant BHA", moment: "soir", frequence: "2 fois / semaine" },
        { nom: "Masque à l’argile", moment: "soir", frequence: "1 fois / semaine" }
      ],
      'mixte': [
        { nom: "Gel nettoyant doux", moment: "matin et soir", frequence: "tous les jours" },
        { nom: "Lotion équilibrante", moment: "matin", frequence: "tous les jours" },
        { nom: "Crème hydratante équilibrante", moment: "soir", frequence: "tous les jours" },
        { nom: "Exfoliant doux", moment: "soir", frequence: "1 à 2 fois / semaine" }
      ],
      'sensible': [
        { nom: "Lait nettoyant apaisant", moment: "soir", frequence: "tous les jours" },
        { nom: "Sérum calmant (niacinamide)", moment: "matin", frequence: "tous les jours" },
        { nom: "Crème réparatrice", moment: "matin et soir", frequence: "tous les jours" },
        { nom: "Masque apaisant", moment: "soir", frequence: "1 fois / semaine" }
      ]
    };
    return base[type] || [];
  };

  const renderHome = () => (
  <div className="chat-options">

    <button onClick={() => handleOptionClick("ai")}>
      ✨ Discuter avec GlowCare AI
    </button>

    <button onClick={() => handleOptionClick("produit")}>
      🔍 En savoir plus sur un produit
    </button>

    <button onClick={() => handleOptionClick("motivation")}>
      💡 Obtenir de la motivation
    </button>

    <button onClick={() => {
        handleOptionClick("ai");
         setChatMessage("Crée-moi une routine skincare personnalisée.");
    }}>
        🧴 Créer une routine complète
    </button>
    <button onClick={() => {
        handleOptionClick("ai");
        setChatMessage(
          "Quels ingrédients dois-je éviter de combiner dans ma routine skincare ?"
        );
    }}>
       ⚠️ Alerte sur les ingrédients incompatibles
    </button>

  </div>
);

  const renderMotivation = () => (
    <div className="chat-subpage">
      <div className="subpage-header">
        <button className="back-button" onClick={() => setCurrentPage('home')}>← Retour</button>
        <button className="close-btn" onClick={handleCloseSubpage}>×</button>
      </div>
      <p className="bubble-text">{response?.motivation}</p>
    </div>
  );
const renderAI = () => (
  <div className="chat-subpage ai-conversation">

    <div className="subpage-header">

      <button
        className="back-button"
        onClick={() => setCurrentPage('home')}
      >
        ← Retour
      </button>

      <button
        className="close-btn"
        onClick={handleCloseSubpage}
      >
        ×
      </button>

    </div>

    <div
      ref={chatScrollRef}
      className="ai-messages"
      style={{
      padding: '5px',
      textAlign: 'left'
  }}
  aria-live="polite"
>

      {chatHistory.length === 0 && (
        <p className="intro-text">
          Pose-moi toutes tes questions skincare ! 🌸
          Je peux te conseiller des produits, créer
          ta routine et t'expliquer les ingrédients.
        </p>
      )}

      {chatHistory.map((item, index) => (
        <div key={index}>

          <div style={{
            backgroundColor: item.role === 'user'
              ? '#f8bbd0'
              : '#fff0f5',
            color: '#4a148c',
            borderRadius: '12px',
            padding: '10px',
            marginBottom: '10px',
            marginLeft: item.role === 'user' ? '20px' : '0',
            marginRight: item.role === 'assistant' ? '20px' : '0',
            fontSize: '13px',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere'
          }}>

            <strong>
              {item.role === 'user' ? 'Toi' : 'GlowCare 🌸'}
            </strong>

            <p>{item.text}</p>

          </div>

          {(item.intent === 'comparison'
            ? []
            : (item.products || [])
            ).map((product, i) => (
            <div
              key={product.id || i}
              className="product-response"
              style={{
                display: 'block',
                marginTop: '5px',
                marginBottom: '10px'
              }}
            >

              <strong>{product.name}</strong>

              {product.image_url && (
                <img
                  src={product.image_url}
                  alt={product.name}
                  style={{
                    display: 'block',
                    maxWidth: '100%',
                    height: '85px',
                    objectFit: 'contain',
                    margin: '8px auto'
                  }}
                  onError={e => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}

              {product.price != null && (
                <p>
                  Prix : {product.price} {product.currency}
                </p>
              )}

              {product.category && (
                <p>{product.category}</p>
              )}

              {product.product_url && (
                <a
                  href={product.product_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Voir le produit
                </a>
              )}

            </div>
          ))}
          {item.intent === 'comparison' &&
  item.products?.length === 2 && (

  <div style={{
    background: '#fff0f5',
    borderRadius: '12px',
    padding: '10px',
    marginBottom: '12px',
    color: '#4a148c',
    fontSize: '13px'
  }}>

    <h4>✨ Comparaison des produits</h4>

    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '8px'
    }}>

      {item.products.map((product, i) => (

        <div key={product.id || i} style={{
          background: '#ffffff',
          borderRadius: '10px',
          padding: '10px',
          overflowWrap: 'anywhere'
        }}>

          {product.image_url && (
            <img
              src={product.image_url}
              alt={product.name}
              style={{
                display: 'block',
                width: '100%',
                height: '85px',
                objectFit: 'contain',
                marginBottom: '10px'
              }}
              onError={e => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}

          <strong>{product.name}</strong>

          <p>
            {product.price} {product.currency}
          </p>

          <p>{product.category}</p>

          {product.product_url && (
            <a
              href={product.product_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Voir le produit
            </a>
          )}

        </div>

      ))}

    </div>

    <div style={{
      background: '#ffffff',
      borderRadius: '10px',
      padding: '10px',
      marginTop: '10px'
    }}>

      {item.products[0].category &&
       item.products[0].category ===
       item.products[1].category && (
        <p>
          <strong>Type commun :</strong>{' '}
          {item.products[0].category}
        </p>
      )}

      {item.comparison?.differences?.shared_concerns
        ?.length > 0 && (
        <p>
          <strong>Préoccupations communes :</strong>{' '}
          {item.comparison.differences.shared_concerns.join(', ')}
        </p>
      )}

      {item.products.every(p =>
        p.price != null && Number.isFinite(Number(p.price))
      ) &&
      item.products[0].currency &&
      item.products[0].currency ===
      item.products[1].currency && (

        <p>
          <strong>💰 Différence de prix :</strong>{' '}

          {Math.abs(
            Number(item.products[0].price) -
            Number(item.products[1].price)
          ).toFixed(2)}

          {' '}{item.products[0].currency}
        </p>

      )}

      {item.comparison?.note && (
        <p>{item.comparison.note}</p>
      )}

    </div>

  </div>

)}

          {item.intent === 'routine' &&
  item.routine?.morning?.length > 0 && (

  <div style={{
    background: '#fff0f5',
    borderRadius: '12px',
    padding: '12px',
    marginBottom: '12px',
    color: '#4a148c',
    fontSize: '13px'
  }}>

    {[
      ['☀️ Routine du matin', item.routine.morning],
      ['🌙 Routine du soir', item.routine.evening]
    ].map(([title, steps]) => (

      <div key={title}>

        <h4>{title}</h4>

        {(steps || []).map((step, i) => (

          <div key={i} style={{
            background: '#ffffff',
            borderRadius: '10px',
            padding: '10px',
            marginBottom: '8px'
          }}>

            <strong>
              {i + 1}. {step.category || step.step || step.type || ''}
            </strong>

            <p>
              {step.name ||
               step.product_name ||
               step.product?.name ||
               step.product?.product_name ||
               'Voir les instructions du produit'}
            </p>

            {(step.image_url || step.product?.image_url) && (
              <img
                src={step.image_url || step.product?.image_url}
                alt="Produit skincare"
                style={{
                  display: 'block',
                  height: '75px',
                  maxWidth: '100%',
                  objectFit: 'contain',
                  margin: '8px auto'
                }}
                onError={e => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            )}

            {(step.price ?? step.product?.price) != null && (
              <p>
                £{step.price ?? step.product?.price}
              </p>
            )}

            {step.note && <p>{step.note}</p>}

          </div>

        ))}

      </div>

    ))}

    {item.routine.total_cost != null && (
      <div style={{
        background: '#f8bbd0',
        borderRadius: '10px',
        padding: '10px',
        marginTop: '12px'
      }}>

        <p>
          <strong>🛍️ Coût total des produits :</strong>
          {' '}£{item.routine.total_cost}
        </p>

        {item.routine.remaining_budget != null && (
          <p>
            Budget restant :
            {' '}£{item.routine.remaining_budget}
          </p>
        )}

      </div>
    )}

  </div>

)}

          {(item.notes || []).map((note, i) => (
            <p
              key={i}
              className="intro-text"
            >
              {note}
            </p>
          ))}

        </div>
      ))}

      {chatLoading && (
        <p className="intro-text">
          GlowCare réfléchit... ✨
        </p>
      )}

    </div>

    <form
      className="product-input"
      onSubmit={sendAIMessage}
    >

      <input
        type="text"
        placeholder="Écris ton message..."
        value={chatMessage}
        onChange={e => setChatMessage(e.target.value)}
        maxLength={2000}
        disabled={chatLoading}
      />

      <button
        type="submit"
        disabled={chatLoading || !chatMessage.trim()}
      >
        {chatLoading ? 'Un instant... 🌸' : 'Envoyer ✨'}
      </button>

    </form>

  </div>
);
const renderProduit = () => (
  <div className="chat-subpage">
    <div className="subpage-header">
      <button className="back-button" onClick={() => setCurrentPage('home')}>← Retour</button>
    </div>

    <div className="product-input">
      <p>Quel est le nom du produit que tu veux connaître&nbsp;?</p>
      <input
        type="text"
        placeholder="Ex&nbsp;: CeraVe Moisturising Cream 50ml"
        value={productName}
        onChange={handleInputChange}
      />
      <button onClick={handleSubmit}>Envoyer</button>
    </div>

    {response?.error && (
  <p className="error-message">
    {response.error}
  </p>
)}

    {response && !response.error && (
      <div className="product-response">
        <div className="product-card">
          <button
            onClick={() => setResponse(null)}
            className="circle-close-btn"
            aria-label="Fermer"
          >
            ×
          </button>

          <p><strong>Nom :</strong> {response["Nom"]}</p>
          <p><strong>Type :</strong> {response["Type"]}</p>
          <p><strong>Prix :</strong> {response["Prix"]}</p>
          <p><strong>Type de peau :</strong> {response["Type de peau"]}</p>
          <p><strong>Problème :</strong> {response["Problème"]}</p>
          <p><strong>Âge recommandé :</strong> {response["Âge recommandé"]}</p>
          {response["Voir le produit"] && (
            <p>
              <strong>Lien :</strong>{" "}
              <a
                href={response["Voir le produit"]}
                target="_blank"
                rel="noopener noreferrer"
              >
                Voir le produit
              </a>
            </p>
          )}
          {response["Image"] && (
            <img
              src={response["Image"]}
              alt="Produit"
              style={{ maxWidth: '100%', borderRadius: '12px', marginTop: '12px' }}
            />
          )}
        </div>
      </div>
    )}
  </div>
);
  const renderRoutine = () => (
    <div className="chat-subpage">
      <div className="subpage-header">
        <button className="back-button" onClick={() => {
          setCurrentPage('home');
          setSkinType(null);
        }}>← Retour</button>
        <button className="close-btn" onClick={handleCloseSubpage}>×</button>
      </div>

      {!skinType ? (
        <>
          <p>Quel est ton type de peau&nbsp;?</p>
          <div className="chat-options" style={{ gap: '6px' }}>
            <button onClick={() => setSkinType('sèche')}>🌸 Sèche</button>
            <button onClick={() => setSkinType('grasse')}>💧 Grasse</button>
            <button onClick={() => setSkinType('mixte')}>🌗 Mixte</button>
            <button onClick={() => setSkinType('sensible')}>🍃 Sensible</button>
          </div>
        </>
      ) : (
        <div className="routine-card">
          <p><strong>Routine pour peau {skinType}</strong></p>
          <ul>
            {getRoutineForSkinType(skinType).map((step, i) => (
              <li key={i}>
                <strong>{step.nom}</strong> – {step.moment} – {step.frequence}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderAlerte = () => (
    <div className="chat-subpage">
      <div className="subpage-header">
        <button className="back-button" onClick={() => setCurrentPage('home')}>← Retour</button>
        <button className="close-btn" onClick={handleCloseSubpage}>×</button>
      </div>
      <div style={{
        background: '#fff8f0',
        padding: '12px',
        borderRadius: '8px',
        color: '#a94442',
        fontSize: '14px',
        lineHeight: '1.6'
      }}>
        <p>
          ⚠️ <strong>Certains ingrédients actifs ne doivent pas être mélangés</strong> dans une même routine.
        </p>
        <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
          <li>🚫 Rétinol + Vitamine C</li>
          <li>🚫 AHA/BHA + Niacinamide</li>
          <li>🚫 Peroxyde de benzoyle + Vitamine C</li>
          <li>🚫 Rétinol + AHA/BHA</li>
          <li>🚫 Vitamine C + Peptides</li>
          <li>🚫 Acide salicylique + Acide glycolique</li>
          <li>🚫 Soufre + Peroxyde de benzoyle</li>
        </ul>
        <p style={{ marginTop: '12px' }}>
          ✨ Alterne ces actifs entre le matin et le soir ou choisis des soins complémentaires adaptés à ta peau.
        </p>
      </div>
    </div>
  );

  return (
    <div className="chatbot-container">
      <div className={`chatbox ${open ? 'open' : ''}`}>
        <div className="chat-header">
          <span>GlowCare • Chat Beauté</span>
          <button className="close-btn" onClick={() => setOpen(false)}>×</button>
        </div>

        <div className="chat-body">
          <img src={avatar} alt="chat-avatar" className="chat-avatar" />
          <p className="intro-text">
            Bonjour ! 💖 Besoin d’un conseil skincare ? <br />
            Je suis là pour t’aider ✨
          </p>

          {currentPage === 'home' && renderHome()}
          {currentPage === 'ai' && renderAI()}
          {currentPage === 'motivation' && renderMotivation()}
          {currentPage === 'produit' && renderProduit()}
          {currentPage === 'routine' && renderRoutine()}
          {currentPage === 'alerte' && renderAlerte()}
        </div>
      </div>

      <button className="chat-toggle" onClick={() => setOpen(!open)}>
        <img src={avatar} alt="Chatbot Toggle" />
      </button>
    </div>
  );
}
