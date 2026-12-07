"use strict";

const CATALOGUES = {
  glomari: [
    {
      id: "refrigerateur", titre: "Réfrigérateur combiné", categorie: "Réfrigération", prix: 245000,
      accroche: "Un espace réfrigéré et un compartiment surgelés dans le même appareil.",
      points: ["Comparez le volume utile des deux compartiments.", "Vérifiez le sens d’ouverture de la porte et le dégagement autour de l’appareil.", "Regardez la consommation énergétique et le type de dégivrage."],
    },
    {
      id: "televiseur", titre: "Smart TV 43 pouces", categorie: "Multimédia", prix: 159000,
      accroche: "Un écran connecté pour le salon, un espace d’accueil ou une salle de réunion.",
      points: ["Vérifiez les applications prises en charge et les possibilités de connexion au Wi-Fi.", "Comptez les ports HDMI nécessaires à vos appareils.", "Mesurez l’espace disponible sur le meuble ou vérifiez le support mural."],
    },
    {
      id: "lavelinge", titre: "Machine à laver 8 kg", categorie: "Électroménager", prix: 189000,
      accroche: "Un lave-linge conçu pour les lessives régulières et les charges plus volumineuses.",
      points: ["Comparez les programmes pour le coton, les textiles délicats et les cycles rapides.", "Vérifiez les conditions de raccordement et d’évacuation.", "Comparez la consommation d’eau et le niveau sonore à l’essorage."],
    },
    {
      id: "climatiseur", titre: "Climatiseur split", categorie: "Climatisation", prix: 225000,
      accroche: "Une solution de climatisation pour une pièce de vie ou un espace de travail.",
      points: ["Faites dimensionner la puissance selon la surface, l’isolation et l’exposition au soleil.", "Repérez où installer les unités intérieure et extérieure.", "Demandez un chiffrage de la pose et de l’entretien."],
    },
    {
      id: "microondes", titre: "Four micro-ondes", categorie: "Électroménager", prix: 65000,
      accroche: "Pour réchauffer ou décongeler vos plats au quotidien.",
      points: ["Comparez la puissance et le volume intérieur.", "Mesurez le diamètre de vos plats avant de choisir le plateau.", "Vérifiez les dégagements nécessaires sur le plan de travail."],
    },
    {
      id: "congelateur", titre: "Congélateur coffre", categorie: "Réfrigération", prix: 175000,
      accroche: "Du rangement pour les réserves de la maison ou d’un petit commerce.",
      points: ["Choisissez le volume utile selon vos réserves habituelles.", "Prévoyez de l’espace au-dessus du coffre pour ouvrir le couvercle.", "Comparez la consommation et les conditions de dégivrage."],
    },
  ],
  gta: [
    {
      id: "ecommerce", titre: "E-commerce opérationnel", categorie: "Commerce", prix: 75000,
      accroche: "Passez de l’idée au premier catalogue en ligne et préparez le parcours de commande.",
      public: "Porteurs de projet, commerçants et personnes qui débutent dans la vente en ligne.",
      points: ["Structurer un catalogue et rédiger des fiches produits.", "Organiser les étapes de commande, de paiement et de livraison.", "Suivre les ventes avec un tableau de bord simple."],
      pratique: "Préparer un mini-catalogue et simuler la prise en charge d’une commande.",
    },
    {
      id: "marketing", titre: "Marketing digital", categorie: "Marketing", prix: 65000,
      accroche: "Choisissez les canaux et les contenus qui conviennent à votre public.",
      public: "Indépendants, petites entreprises et futurs chargés de communication.",
      points: ["Définir son audience et ses objectifs.", "Planifier des publications et préparer un budget de campagne.", "Lire les résultats pour ajuster le contenu et les dépenses."],
      pratique: "Construire un calendrier éditorial et le plan d’une première campagne.",
    },
    {
      id: "bureautique", titre: "Bureautique professionnelle", categorie: "Bureautique", prix: 45000,
      accroche: "Gagnez en autonomie avec les documents, les tableurs et les présentations.",
      public: "Débutants, étudiants et professionnels qui souhaitent consolider leurs bases.",
      points: ["Mettre en forme un document professionnel.", "Créer un tableau de suivi et utiliser les formules courantes.", "Préparer et partager une présentation claire."],
      pratique: "Réaliser un dossier avec un courrier, un budget simple et une présentation.",
    },
    {
      id: "gestionboutique", titre: "Gestion de boutique", categorie: "Commerce", prix: 85000,
      accroche: "Organisez votre assortiment, votre stock et votre accueil client.",
      public: "Responsables de point de vente, commerçants et futurs revendeurs.",
      points: ["Organiser le réassort et tenir un inventaire.", "Calculer une marge et suivre les ventes.", "Mettre en place des routines d’ouverture, de vente et de clôture."],
      pratique: "Construire un tableau de suivi de stock et un plan de réassort.",
    },
    {
      id: "affiliation", titre: "Affiliation et vente digitale", categorie: "Commerce", prix: 50000,
      accroche: "Apprenez à recommander des produits et à suivre les résultats de vos actions.",
      public: "Créateurs de contenu, vendeurs et personnes qui explorent l’affiliation.",
      points: ["Lire les conditions d’un programme et ses règles de commission.", "Créer des contenus qui présentent clairement les offres et le partenariat.", "Mesurer les clics et les ventes attribuées."],
      pratique: "Concevoir une campagne d’affiliation fictive à partir d’un produit.",
    },
    {
      id: "mentorat", titre: "Mentorat entrepreneurial", categorie: "Mentorat", prix: 90000,
      accroche: "Clarifiez vos priorités et préparez les premières étapes de votre projet.",
      public: "Entrepreneurs en phase de lancement ou de réorganisation de leur activité.",
      points: ["Décrire son offre, ses clients et ses premiers canaux de vente.", "Hiérarchiser les actions et fixer des échéances réalistes.", "Définir des indicateurs de suivi pour les premières semaines."],
      pratique: "Formaliser un plan d’action pour les 30 prochains jours.",
    },
  ],
};
