"use strict";
/**
 * Game traits with their French description, scraped from pathfinder-fr
 * (traits.json — the compendium packs have no "trait" category). Used by the
 * "Traits" subject of the sheet Bibliothèque. Generated data : do not edit by
 * hand, the extraction tool emits this wrapper with the next re-scrap.
 */
var LIBRARY_TRAITS = [
  {
    "key" : "aberration",
    "name" : "Aberration",
    "description" : "Les aberrations sont des créatures venant des plans au-delà ou des corruptions de l'ordre naturel."
  },
  {
    "key" : "finisher",
    "name" : "Aboutissement",
    "description" : " Les aboutissements sont des mouvements spectaculaires qui viennent conclure une attaque. Vous ne pouvez utiliser un aboutissement que si vous possédez du panache et vous perdez immédiatement du panache après avoir accompli un aboutissement. Une fois que vous avez utilisé un aboutissement, vous ne pouvez plus utiliser d'actions qui possèdent le trait attaque pendant le reste de votre tour. Certaines actions d'aboutissement vous accordent également un effet en cas d'échec. Si votre aboutissement réussit, vous pouvez choisir d'appliquer l'effet d'échec à la place."
  },
  {
    "key" : "acid",
    "name" : "Acide",
    "description" : "Les effets possédant ce trait infligent des dégâts d'acide. Les créatures qui possèdent ce trait ont une connexion magique à l'acide."
  },
  {
    "key" : "additive",
    "name" : "Additif",
    "description" : "Les dons avec le trait additif vous permettent d'ajouter des substances spéciales aux consommables alchimiques que vous créez lorsque vous utilisez <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'yzNJgwzV9XqEhKc6', 'param__object__label': this.textContent})\">Alchimie rapide</div> pour créer un consommable (vous ne pouvez pas utiliser d'additifs avec Fioles rapides). Vous ne pouvez ajouter qu'un seul additif à un unique objet alchimique. Vous ne pouvez ajouter un additif qu'une seule fois par round et la plupart des capacités additives spécifient un sous-ensemble de consommables alchimiques auxquels vous pouvez les ajouter."
  },
  {
    "key" : "additive0",
    "name" : "Additif 0",
    "description" : ""
  },
  {
    "key" : "additive1",
    "name" : "Additif 1",
    "description" : ""
  },
  {
    "key" : "additive2",
    "name" : "Additif 2",
    "description" : ""
  },
  {
    "key" : "additive3",
    "name" : "Additif 3",
    "description" : ""
  },
  {
    "key" : "aeon",
    "name" : "Aéon",
    "description" : "Ces veilleurs se considèrent comme les défenseurs de la réalité. Les éons traditionnels ont des natures et des formes duales et leurs intérêts sont soumis à la même dichotomie et communiquent par le biais d'un étrange galimatias de données sensorielles envoyées par télépathie appelé la conceptualisation. Les axiomites et leurs créations sont des éons mais ne partagent pas toutes les caractéristiques des éons traditionnels."
  },
  {
    "key" : "aesir",
    "name" : "Aesir",
    "description" : "Les Aésirs sont des veilleurs souvent belliqueux des plans chaotiques qui affinent leurs compétences au combat et se préparent à une confrontation finale à la fin du multivers."
  },
  {
    "key" : "agathion",
    "name" : "Agathion",
    "description" : "Cette famille de célestes à l'aspect animal est originaire du Nirvana. La plupart des agathions sont neutres bons, ont une vision dans le noir et une faiblesse au mal."
  },
  {
    "key" : "operative",
    "name" : "Agent",
    "description" : ""
  },
  {
    "key" : "agile",
    "name" : "Agile",
    "description" : "La pénalité d'attaques multiples que vous subissez avec cette arme lors de la deuxième attaque de votre tour est de -4 au lieu de -5, puis de -8 au lieu de -10 pour les attaques suivantes durant ce tour."
  },
  {
    "key" : "air",
    "name" : "Air",
    "description" : "Les effets dotés du trait air permettent de manipuler ou de créer de l'air. Ceux qui permettent de manipuler l'air n'ont aucun effet dans le vide ou une zone dépourvue d'air. Les créatures dotées de ce trait sont essentiellement constituées d'air ou possèdent une connexion magique avec l'air magique."
  },
  {
    "key" : "aiuvarin",
    "name" : "Aiuvarin",
    "description" : "Une créature disposant de ce trait possède l'héritage polyvalent aiuvarin. Les aiuvarins sont une ascendance mixte, incluant les elfes ou d'autres aiuvarins. Une capacité avec cette caractéristique ne peut être utilisée ou sélectionnée que par des aiuvarins."
  },
  {
    "key" : "adjusted",
    "name" : "Ajusté",
    "description" : "L'objet d'équipement vient avec un ajustement décrit dans son entrée. Cet ajustment est intégré dans l'équipement de manière permanente, ce qui signifie que l'objet ne peut ni se voir ajouté un autre ajustement, ni être remplacé par un autre ajustment. Si l'ajustment altère les statistiques de base de l'objet, en lui ajoutant par exemple le trait bruyant, cela se retrouve dans l'entrée dela table de l'équipement."
  },
  {
    "key" : "adjustment",
    "name" : "Ajustement",
    "description" : "Les objets dotés de ce trait sont destinés à modifier des pièces d'équipement existantes, généralement des armures, des boucliers et des armes. L'objet indiquera le type d'équipement qu'il modifie. Une pièce d'équipement ne peut être affectée que par un seul ajustement à la fois. Sauf indication contraire, l'ajout ou le retrait d'un ajustement nécessite l'utilisation d'une activité de 10 minutes et d'un kit de réparation."
  },
  {
    "key" : "alchemical",
    "name" : "Alchimique",
    "description" : "Les objets alchimiques sont alimentés par des réactions de réactifs alchimiques. À moins d'une indication contraire, les objets alchimiques ne sont pas magiques et n'émettent pas d'aura magique. Les créatures alchimiques sont partiellement alimentées par des réactions alchimiques."
  },
  {
    "key" : "alchemist",
    "name" : "Alchimiste",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Alchimiste."
  },
  {
    "key" : "powered",
    "name" : "Alimenté",
    "description" : "Cette arme au corps-à-corps utilise une batterie. Vous pouvez activer ou désactiver une arme alimentée avec une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> ou en même temps que vous la dégainez ou la rangez. Cette arme est livrée avec une batterie commerciale installée et utilise 1 charge par jour (au lieu de 1 charge par attaque). Si vous tentez d'attaquer avec une arme alimentée qui n'est pas chargée ou qui est désactivée, elle fonctionne comme une arme improvisée."
  },
  {
    "key" : "reach",
    "name" : "Allonge",
    "description" : "Les attaques naturelles avec ce trait peuvent être utilisées pour attaquer des créatures jusqu'à la distance indiquée au lieu des seules créatures adjacentes. Les armes avec ce trait sont longues et peuvent être utilisées pour attaquer des créatures jusqu'à 3 m au lieu des seules créatures adjacentes. Pour les créatures qui ont déjà une allonge avec un membre ou des membres qui manient l'arme, l'arme accroît leur portée de 1,5 m."
  },
  {
    "key" : "reach0",
    "name" : "Allonge 0 feet (0m)",
    "description" : ""
  },
  {
    "key" : "reach1000",
    "name" : "Allonge 1.000 feet (300m)",
    "description" : ""
  },
  {
    "key" : "reach10",
    "name" : "Allonge 10 feet (3m)",
    "description" : ""
  },
  {
    "key" : "reach100",
    "name" : "Allonge 100 feet (30m)",
    "description" : ""
  },
  {
    "key" : "reach120",
    "name" : "Allonge 120 feet (36m)",
    "description" : ""
  },
  {
    "key" : "reach15",
    "name" : "Allonge 15 feet (4,5m)",
    "description" : ""
  },
  {
    "key" : "reach20",
    "name" : "Allonge 20 feet (6m)",
    "description" : ""
  },
  {
    "key" : "reach200",
    "name" : "Allonge 200 feet (60m)",
    "description" : ""
  },
  {
    "key" : "reach25",
    "name" : "Allonge 25 feet (7,5m)",
    "description" : ""
  },
  {
    "key" : "reach30",
    "name" : "Allonge 30 feet (9m)",
    "description" : ""
  },
  {
    "key" : "reach40",
    "name" : "Allonge 40 feet (12m)",
    "description" : ""
  },
  {
    "key" : "reach50",
    "name" : "Allonge 50 feet (15m)",
    "description" : ""
  },
  {
    "key" : "reach60",
    "name" : "Allonge 60 feet (18m)",
    "description" : ""
  },
  {
    "key" : "soulbound",
    "name" : "Âme liée",
    "description" : "Ces créatures artificielles sont améliorées mentalement par un fragment de l'âme d'une créature autrefois vivante."
  },
  {
    "key" : "wraith",
    "name" : "Âme-en-peine",
    "description" : "Une âme-en-peine est une créature morte-vivante incorporelle imprégnée d'énergie du vide et animée par une haine de toute vie."
  },
  {
    "key" : "upgrade",
    "name" : "Amélioration",
    "description" : "Les armes peuvent être personnalisées avec des améliorations, lesquelles incluent des modifications d'arme technologiques et des fusions d'arme. Ceci indique le nombre d'améliorations que l'arme peut utiliser."
  },
  {
    "key" : "amphibious",
    "name" : "Amphibie",
    "description" : "Une créature amphibie peut respirer dans l'eau comme dans l'air, même si elle se trouve hors de son environnement de prédilection, généralement sans limite de temps ou au moins pendant plusieurs heures. Ces créatures ont souvent une Vitesse de nage. Leurs <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappes</div> à mains nues contondantes et tranchantes ne subissent pas la pénalité habituelle de -2 du fait d'être sous l'eau."
  },
  {
    "key" : "amp",
    "name" : "Ampli",
    "description" : "Les amplis sont des mentalisations spéciales qui modifient les propriétés de vos tours de magie psi. Vous ne pouvez appliquer un ampli qu'à un tour de magie psi, en dépensant 1 Point de focalisation par une action gratuite. Si votre prochaine action consiste à lancer un tour de magie psi, vous obtenez son effet amplifié. Si le sort est une réaction ou une action gratuite déclenchée, vous dépensez le Point de focalisation pendant cette action pour ajouter l'effet amplifié. La concentration singulière pour amplifier un tour de magie psi signifie qu'à moins d'une indication contraire, vus ne pouvez appliquer qu'un ampli à un tour de magie psi donné et vous ne pouvez pas à la fois appliquer un ampli et un capacité de mutamagie à un tour de magie en même temps. Si l'ampli et le tour de magie amplifiés infligent des dégâts du même type, combinez les dégâts pour les besoins des résistances et des faiblesses. Les dons avec le trait ampli procurent des amplis différents que vous pouvez appliquer aux tours de magie psi au lieu de leurs amplis ordinaires. Si un ampli possède son propre effet, son rang est le même que celui du tour de magie amplifié."
  },
  {
    "key" : "boost1",
    "name" : "Amplifié 1",
    "description" : ""
  },
  {
    "key" : "boost1d10",
    "name" : "Amplifié 1d10",
    "description" : ""
  },
  {
    "key" : "boost1d12",
    "name" : "Amplifié 1d12",
    "description" : ""
  },
  {
    "key" : "boost1d4",
    "name" : "Amplifié 1d4",
    "description" : ""
  },
  {
    "key" : "boost1d6",
    "name" : "Amplifié 1d6",
    "description" : ""
  },
  {
    "key" : "boost1d8",
    "name" : "Amplifié 1d8",
    "description" : ""
  },
  {
    "key" : "boost2d10",
    "name" : "Amplifié 2d10",
    "description" : ""
  },
  {
    "key" : "wornamulet",
    "name" : "Amulette portée",
    "description" : ""
  },
  {
    "key" : "anadi",
    "name" : "Anadi",
    "description" : "Un peuple reclus du Garund qui ressemble à des araignées et peut prendre des formes humaines."
  },
  {
    "key" : "analog",
    "name" : "Analogue",
    "description" : "Cette arme est dépourvue d'électronique avancée, de systèmes informatiques et de sources d'énergie électrique, mais a été fabriquée et calibrée à l'aide d'une technologie avancée. Cette arme est immunisée contre les capacités qui ciblent la technologie. Les runes d'armes ne fonctionnent pas sur cette arme à moins qu'elle ne possède également le trait archaïque."
  },
  {
    "key" : "anchoring",
    "name" : "Ancrage",
    "description" : "Vous ne pouvez utiliser des capacités disposant du trait ancrage que lorsque votre champ quantique est activé. Si vous utilisez une de ces capacités lors de votre tour, en plus des effets décrits, elle Maintient automatiquement votre champ quantique."
  },
  {
    "key" : "android",
    "name" : "Androïde",
    "description" : "Une ascendance humanoïde synthétique créée par des moyens artificiels. Plus courant en Numérie."
  },
  {
    "key" : "xenometricandroid",
    "name" : "Androïde xénométrique",
    "description" : "A creature with this trait is a member of the xenometric android versatile heritage. These artificially constructed beings are made to resemble a particular species. An ability with this trait can be used or selected only by xenometric androids."
  },
  {
    "key" : "angel",
    "name" : "Ange",
    "description" : "Cette famille de célestes sont des messagers et des combattants. La plupart des anges sont saints, possèdent vision dans le noir et présentent une faiblesse contre ce qui est impie."
  },
  {
    "key" : "animal",
    "name" : "Animal",
    "description" : "Un animal est une créature ayant une intelligence relativement faible. Il ne dispose pas habituellement d'un attribut d'Intelligence supérieur à -4, ne peut pas parler une langue et ne peut pas être qualifié dans des compétences basées sur l'Intelligence."
  },
  {
    "key" : "awakenedanimal",
    "name" : "Animal éveillé",
    "description" : "Les animaux éveillés étaient autrefois des créatures normales avant d'obtenir de la sapience."
  },
  {
    "key" : "beastkin",
    "name" : "Animanthrope",
    "description" : "Humanoïdes qui peuvent se transformer partiellement ou totalement en formes animales."
  },
  {
    "key" : "animist",
    "name" : "Animiste",
    "description" : "Ceci indique des capacités de la classe d'animiste"
  },
  {
    "key" : "wornring",
    "name" : "Anneau porté",
    "description" : ""
  },
  {
    "key" : "anugobu",
    "name" : "Anugobu",
    "description" : ""
  },
  {
    "key" : "aphorite",
    "name" : "Aphorite",
    "description" : "Un type de scion planaire descendant d'un être venu d'Axis, le plan de la loi."
  },
  {
    "key" : "apex",
    "name" : "Apogée",
    "description" : "Lorsque vous investissez un objet qui possède le trait apogée, il améliore un de vos attributs, soit en augmentant le modificateur d'attribut de 1 soit en le portant à +4, selon ce qui vous donnerait la valeur la plus élevée. Cela vous donne tous les avantages du nouveau modificateur d'attribut jusqu'à ce que vous cessiez de l'investir. Par exemple, en plus d'augmenter les jets que vous faites en utilisant cet attribut, augmenter votre Intelligence vous permet de devenir qualifié dans une compétence supplémentaire et d'apprendre une nouvelle langue et augmenter votre Constitution vous accorde plus de Points de vie.\n\nUn objet d'apogée n'accorde cet avantage que la première fois qu'il est investi au cours d'une période de 24 heures et vous ne pouvez utiliser qu'un seul objet d'apogée la fois. Si vous tentez d'investir un objet d'apogée alors que vous en avez déjà investi un, vous n'obtenez pas l'augmentation du modificateur d'attribut, bien que vous obteniez tous les autres effets liés au fait d'Investir cet objet."
  },
  {
    "key" : "apparition",
    "name" : "Apparition",
    "description" : "Les apparitions sont des entités spirituelles qui n'ont généralement pas de pouvoir, de cohésion ou les attaches nécessaires pour pénétrer ou affecter le monde physique. Contrairement à un fantôme, une apparition n'a pas besoin d'avoir été une créature vivante et peut être le souvenir spirituel d'un lieu ou d'un événement particulièrement significatif. Les apparitions dépendent des animistes pour interagir avec d'autres personnes et choses et ne peuvent généralement pas être ciblées ou affectées par des sorts ou des capacités autres que ceux de l'animiste avec lequel elles sont harmonisées. Les dons et capacités d'animiste qui affectent les esprits n'affectent les apparitions que si elles le précisent expressément.\n\nLes capacités d'animiste avec le trait apparition impliquent qu'une ou plusieurs de vos apparitions agissent à vos côtés. Vous devez être harmonisé avec au moins une apparition pour utiliser une capacité d'apparition et certaines capacités peuvent préciser dans leurs conditions avec quelle apparition vous devez être harmonisé. En règle générale, vous êtes censé être toujours harmonisé avec vos apparitions au cours de vos préparatifs quotidiens mais, dans de rares circonstances ou suite à l'utilisation de certaines capacités d'animiste, vos apparitions pourraient être dispersées ou séparées de vous pendant un certain temps. Vous n'êtes pas harmonisé avec les apparitions dispersées."
  },
  {
    "key" : "calling",
    "name" : "Appel",
    "description" : "Le trait appel identifie les options mécaniques qu'un personnage obtient lorsqu'il obtient pour la première fois un pouvoir mythique. Chaque option d'appel accorde une manière d'utiliser et de regagner des Points Mythiques."
  },
  {
    "key" : "appliedtobootscapecloakorumbrella",
    "name" : "Appliqué à des bottes, une cape, un manteau ou un parapluie",
    "description" : ""
  },
  {
    "key" : "appliedtoshield",
    "name" : "Appliqué à un bouclier",
    "description" : ""
  },
  {
    "key" : "appliedtoanyitemoflightornegligiblebulk",
    "name" : "Appliqué à un objet d'encombrement léger ou négligeable",
    "description" : ""
  },
  {
    "key" : "appliedtobasketbagorcontainer",
    "name" : "Appliqué à un panier, un sac ou un autre contenant",
    "description" : ""
  },
  {
    "key" : "appliedtoanyvisiblearticleofclothing",
    "name" : "Appliqué à un quelconque vêtement visible",
    "description" : ""
  },
  {
    "key" : "appliedtoawindpoweredvehicle",
    "name" : "Appliqué à un véhicule mu par le vent",
    "description" : ""
  },
  {
    "key" : "appliedtoaweapon",
    "name" : "Appliqué à une arme",
    "description" : ""
  },
  {
    "key" : "appliedtoanoninjectionmeleepiercingweapon",
    "name" : "Appliqué à une arme au corps-à-corps sans injection qui inflige des dégâts perforants",
    "description" : ""
  },
  {
    "key" : "appliedtoarmor",
    "name" : "Appliqué à une armure",
    "description" : ""
  },
  {
    "key" : "appliedtomediumheavyarmor",
    "name" : "Appliqué à une armure Intermédiaire ou Lourde",
    "description" : ""
  },
  {
    "key" : "appliedtoarmororunarmored",
    "name" : "Appliqué à une armure ou à des vêtements de défense sans armure",
    "description" : ""
  },
  {
    "key" : "appliedtoduelingcapeorshield",
    "name" : "Appliqué à une cape de duel ou un bouclier",
    "description" : ""
  },
  {
    "key" : "appliedtobeltcapecloakorscarf",
    "name" : "Appliqué à une ceinture, une cape, une écharpe ou un manteau",
    "description" : ""
  },
  {
    "key" : "appliedtobucklershield",
    "name" : "Appliqué à une targe ou un bouclier",
    "description" : ""
  },
  {
    "key" : "appliedtofootwear",
    "name" : "Appliqué aux chaussures",
    "description" : ""
  },
  {
    "key" : "aquatic",
    "name" : "Aquatique",
    "description" : "Les créatures aquatiques sont chez elles sous l'eau. Leurs frappes à mains nues contondantes et tranchantes ne subissent pas la pénalité habituelle de -2 lorsqu'elles sont sous l'eau. Les créatures aquatiques peuvent respirer sous l'eau mais pas à l'air libre."
  },
  {
    "key" : "arc",
    "name" : "Arc",
    "description" : "L'attaque forme un arc redirigé vers la créature ennemie la plus proche à moins de 3 mètres de la cible initiale. Si la CA de la cible secondaire est inférieure au résultat de votre jet d'attaque, vous infligez à cette créature des dégâts d'électricité égaux à 1 par dé de dégâts de l'arme."
  },
  {
    "key" : "arcane",
    "name" : "Arcanique",
    "description" : "Cette magie provient de la tradition arcanique qui est fondée sur la logique et la rationalité. Tout ce qui possède ce trait est magique. Une créature possédant ce trait est principalement constituée ou possède un lien fort avec la magie arcanique."
  },
  {
    "key" : "archaic",
    "name" : "Archaïque",
    "description" : "Cette arme est fabriquée à l'aide de méthodes et de matériaux traditionnels mais n'est pas adaptée pour frapper les armures modernes. Toutes les armes du jeu de rôle Pathfinder possèdent le trait archaïque. Les runes d'armes fonctionnent normalement avec les armes archaïques."
  },
  {
    "key" : "archetype",
    "name" : "Archétype",
    "description" : "Ce don appartient à un archétype."
  },
  {
    "key" : "archon",
    "name" : "Archon",
    "description" : "Les membres de cette famille de célestes sont les protecteurs du Paradis et sont généralement saints. Ils possèdent une vision dans le noir et une faiblesse contre l'impie."
  },
  {
    "key" : "ardande",
    "name" : "Ardande",
    "description" : "Les ardandes sont des descendants planaires des kizidhars et d'autres êtres de l'élément bois."
  },
  {
    "key" : "weapons",
    "name" : "Armes",
    "description" : ""
  },
  {
    "key" : "artifact",
    "name" : "Artefact",
    "description" : "Les objets dotés de ce trait sont des artefacts. Ces objets magiques ne peuvent pas être fabriqués par des moyens normaux et ne peuvent pas être endommagés par des moyens normaux. Les artefacts sont toujours rares ou uniques."
  },
  {
    "key" : "astral",
    "name" : "Astral",
    "description" : "Les créatures astrales sont originaires du plan Astral. Elles peuvent survivre aux effets environnementaux de base du plan Astral."
  },
  {
    "key" : "astrazoan",
    "name" : "Astrazoãn",
    "description" : ""
  },
  {
    "key" : "asura",
    "name" : "Asura",
    "description" : "Ces fiélons loyaux sont des manifestations physiques d'accidents divins. Les asuras possèdent généralement une vision dans le noir, une immunité aux malédictions et une faiblesse contre le bien."
  },
  {
    "key" : "athamaru",
    "name" : "Athamaru",
    "description" : "Les athamarus sont des humanoïdes aquatiques ressemblant à des poissons."
  },
  {
    "key" : "locathah",
    "name" : "Athamaru",
    "description" : ""
  },
  {
    "key" : "attached",
    "name" : "Attaché",
    "description" : "Une arme attachée doit être combinée à un autre équipement pour pouvoir être utilisée. Le trait indique le type d'objet auquel l'arme doit être attachée. Vous devez manier ou porter l'objet auquel l'arme est attachée pour pouvoir attaquer avec. Par exemple, les pointes de bouclier sont attachées à un bouclier, ce qui vous permet d'attaquer avec les pointes au lieu de donner un coup de bouclier. Une arme attachée est généralement rivetée ou intégrée à l'objet auquel elle est attachée. En règle générale, un objet ne peut avoir qu'une seule arme qui lui est attachée. Une arme attachée peut être fixée à un objet en y consacrant 10 minutes de travail et un test réussi d'Artisanat DD 10. Ceci inclut le temps nécessaire pour retirer l'arme d'un objet précédent, si nécessaire. Si un objet est détruit, l'arme qui y est attachée peut généralement être récupérée. Typiquement, l'arme ne peut être utilisée si l'objet auquel elle est attachée est brisé."
  },
  {
    "key" : "attachedtoshipsbow",
    "name" : "Attaché à la proue d'un navire",
    "description" : ""
  },
  {
    "key" : "attachedtoshield",
    "name" : "Attaché à un bouclier",
    "description" : ""
  },
  {
    "key" : "attachedtocrossboworfirearm",
    "name" : "Attaché à une arbalète ou une arme à feu",
    "description" : ""
  },
  {
    "key" : "attachedtocrossboworfirearmfiringmechanism",
    "name" : "Attaché à une arbalète ou une arme à feu (Détente)",
    "description" : ""
  },
  {
    "key" : "attachedtocrossboworfirearmscope",
    "name" : "Attaché à une arbalète ou une arme à feu (Lunette)",
    "description" : ""
  },
  {
    "key" : "attachedtofirearm",
    "name" : "Attaché à une arme à feu",
    "description" : ""
  },
  {
    "key" : "attachedtofirearmscope",
    "name" : "Attaché à une arme à feu (Lunette)",
    "description" : ""
  },
  {
    "key" : "attachedtofirearmfiringmechanism",
    "name" : "Attaché à une arme à feu (Mécanisme de tir)",
    "description" : ""
  },
  {
    "key" : "attachedtoathrownweapon",
    "name" : "Attaché à une arme de jet",
    "description" : ""
  },
  {
    "key" : "attack",
    "name" : "Attaque",
    "description" : "Une capacité dotée de ce trait implique une attaque. Pour chaque attaque que vous portez après la première lors de votre tour, vous subissez une pénalité d'attaques multiples."
  },
  {
    "key" : "auditory",
    "name" : "Audible",
    "description" : "Les actions et les effets audibles dépendent du son. Une action possédant le trait audible peut seulement être accomplie avec succès si la créature qui y fait appel peut parler ou produire autrement les sons nécessaires. Un sort ou un effet doté du trait audible affecte seulement les cibles qui peuvent l'entendre. Cela ne s'applique qu'aux parties sonores de l'effet telles que déterminées par le MJ. Cet effet est différent d'un effet de son, ce dernier affectant même les cibles qui ne peuvent pas l'entendre (comme les cibles sourdes) tant que l'effet lui‑même produit un son."
  },
  {
    "key" : "aura",
    "name" : "Aura",
    "description" : "Une aura est une émanation qui se dégage de vous en permanence et affecte les créatures qui se trouvent dans un certain rayon autour de vous. Une aura peut également faire référence à la signature magique d'un objet."
  },
  {
    "key" : "automaton",
    "name" : "Automate",
    "description" : "Une créature avec ce trait est un membre d'une ascendance automate."
  },
  {
    "key" : "automatic",
    "name" : "Automatique",
    "description" : "En plus d’une <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> normale, vous pouvez tirer avec cette arme en utilisant l'action Tir automatique."
  },
  {
    "key" : "other",
    "name" : "Autre",
    "description" : ""
  },
  {
    "key" : "azarketi",
    "name" : "Azarketi",
    "description" : "Des humanoïdes amphibies qui vivent au sein des mers de la région de la mer Intérieure, descendants prétendument du peuple Azlante. Quelques fois appelés « Homme-branchies» ou « Bas Azlantes ». Les Azarketis sont des rejetons d'êtres humains qui se sont adaptés pour vivre dans des communautés aquatiques. Ils ont des branchies, des doigts palmés et de petites nageoires et peuvent survivre dans ou hors de l'eau."
  },
  {
    "key" : "azata",
    "name" : "Azata",
    "description" : "Cette famille de célestes est originaire de l'Élysée. Ils sont typiquement saints, possèdent vision dans le noir et une faiblesse au fer froid et contre l'impie."
  },
  {
    "key" : "wand",
    "name" : "Baguette",
    "description" : "Une baguette contient un unique sort que vous pouvez lancer une fois par jour."
  },
  {
    "key" : "sweep",
    "name" : "Balayage",
    "description" : "Cette arme effectue de larges attaques par balayage ou par rotation, ce qui facilite l'attaque de plusieurs ennemis. Lorsque vous attaquez avec cette arme, vous obtenez un bonus de circonstances de +1 à votre jet d'attaque si vous avez déjà tenté d'attaquer une cible différente ce tour-ci en utilisant cette arme."
  },
  {
    "key" : "worncirclet",
    "name" : "Bandeau porté",
    "description" : ""
  },
  {
    "key" : "bantrid",
    "name" : "Bantrid",
    "description" : "A creature with this trait is a member of the bantrid ancestry. These small, anosmatic aberrations have a column-like body mounted on an organic rolling foot-orb and have trouble remaining stationary. An ability with this trait can be used or selected only by bantrids."
  },
  {
    "key" : "barathu",
    "name" : "Barathu",
    "description" : ""
  },
  {
    "key" : "barbarian",
    "name" : "Barbare",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Barbare."
  },
  {
    "key" : "wornbarding",
    "name" : "Bardage porté",
    "description" : ""
  },
  {
    "key" : "bard",
    "name" : "Barde",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Barde."
  },
  {
    "key" : "barding",
    "name" : "Bardes",
    "description" : "Vous pouvez vous procurer des armures spécifiques aux animaux, appelées bardes. Tous les animaux sont qualifiés avec les bardes légère et les animaux entraînés au combat sont qualifiés en bardes lourdes. Les bardes utilisent les mêmes règles que les armures à l'exception de ce qui suit. Le Prix et l'Encombrement des bardes sont calculés en fonction de la taille de l'animal. Contrairement à une armure, l'entrée Force est listée sous la forme d'un modificateur et non d'un score. Les bardes nee peuvent pas être gravées de runes magiques, bien que des bardes magiques spécifiques pourraient être disponibles."
  },
  {
    "key" : "staff",
    "name" : "Bâton",
    "description" : "Cet objet magique conserve les sorts d'un thème particulier et permet à un incantateur de lancer des sorts supplémentaires en préparant le bâton."
  },
  {
    "key" : "beast",
    "name" : "Bête",
    "description" : "Une créature qui ressemble à un animal, mais qui est dotée d'un modificateur d'Intelligence d'au moins de -3 est généralement une bête. Contrairement à un animal, une bête peut être capable de parler et de raisonner."
  },
  {
    "key" : "biotech",
    "name" : "Biotech",
    "description" : "Les augmentations biotechnologiques comprennent des modifications de votre ADN combinées à des implants d'origine biologique qui s'intègrent à votre physiologie. Les augmentations biotechnologiques ne sont pas magiques, bien que nombre d'entre elles proviennent (ou imitent) les créatures qui sont magiques par nature."
  },
  {
    "key" : "injury",
    "name" : "Blessure",
    "description" : "Un poison de blessure est activé en l'appliquant à une arme ou à une munition et cela affecte la cible de la première <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> faite en utilisant l'objet empoisonné. Si cette <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> est un succès et inflige des dégâts perforants ou tranchants, la cible doit tenter un jet de sauvegarde contre le poison. En cas d'échec de la <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div>, la cible n'est pas affectée, mais le poison reste sur l'arme et vous pouvez réessayer. En cas d'échec critique ou si la <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> n'inflige pas de dégâts tranchants ou perforants pour une autre raison, le poison est dépensé mais la cible n'est pas affectée."
  },
  {
    "key" : "wood",
    "name" : "Bois",
    "description" : "Les effets dotés du trait bois conjurent ou manipulent le bois. Ceux qui manipulent le bois n'ont aucun effet dans une zone dépourvue de bois. Les créatures dotées de ce trait sont principalement constituées de bois ou ont un lien avec le bois magique."
  },
  {
    "key" : "bomb",
    "name" : "Bombe",
    "description" : "Une bombe alchimique réunit des éléments alchimiques volatils qui explosent quand la bombe percute une créature ou un objet. La plupart des bombes alchimiques infligent des dégâts, mais certaines d'entre elles causent d'autres effets."
  },
  {
    "key" : "borai",
    "name" : "Borai",
    "description" : "A creature with this trait has the borai versatile heritage. An ability with this trait can be used or selected only by borai."
  },
  {
    "key" : "wornboots",
    "name" : "Bottes portées",
    "description" : ""
  },
  {
    "key" : "shieldthrow20",
    "name" : "Bouclier de jet 6 m",
    "description" : ""
  },
  {
    "key" : "shieldthrow30",
    "name" : "Bouclier de jet 9 m",
    "description" : ""
  },
  {
    "key" : "boggard",
    "name" : "Bourbiérin",
    "description" : "Les bourbiérins sont des humanoïdes ressemblant à des grenouilles. Ils possèdent généralement vision dans le noir."
  },
  {
    "key" : "wornbracelet",
    "name" : "Bracelet porté",
    "description" : ""
  },
  {
    "key" : "wornbracers",
    "name" : "Bracelets d'archer portés",
    "description" : ""
  },
  {
    "key" : "brandish",
    "name" : "Brandi",
    "description" : "Le trait brandi indique une capacité qui implique que vous agitiez ou exhibiez votre bannière d'une autre manière. Pour utiliser une capacité doté du trait brandi, vous devez tenir votre bannière dans une main ou manier l'arme à laquelle elle est attachée. Comme vous devez activement faire signe avec votre bannière pour diriger les membres de votre escouade lorsque vous utilisez une tactique avec le trait brandi, vous ne pouvez pas utiliser d'action gratuite ou de réaction octroyée par une tactique brandie sauf si c'est explicitement précisé."
  },
  {
    "key" : "wornarmbands",
    "name" : "Brassards portés",
    "description" : ""
  },
  {
    "key" : "bravado",
    "name" : "Bravade",
    "description" : "Les actions avec ce trait peuvent accorder du panache, en fonction du résultat du test qu'elle implique. Si vous réussissez au test d'une action avec le trait bravoure, vous obtenez du panache et si vous obtenez un échec (mais pas un échec critique) au test, vous obtenez du panache mais uniquement jusqu'à la fin de votre prochain tour. Ces effets peuvent être appliqués même si l'action n'a eu aucun autre effet en raison d'un échec ou de l'immunité d'une créature."
  },
  {
    "key" : "brenneri",
    "name" : "Brenneri",
    "description" : "A creature with this trait is a member of the brenneri ancestry. They are friendly otter-like humanoids who can swim and hold their breath for long periods. An ability with this trait can be used or selected only by brenneris"
  },
  {
    "key" : "swashbuckler",
    "name" : "Bretteur",
    "description" : "Cela indique des capacités de la classe de Bretteur."
  },
  {
    "key" : "cobbled",
    "name" : "Bricolé",
    "description" : "Cette arme à feu est bricolée et risque de connaître des ratés. Peu importe la façon dont vous l'entretenez, sur un jet d'attaque raté, l'attaque rate et vous devez effectuer un . Si vous échouez à ce test, l'arme a des ratés."
  },
  {
    "key" : "brutal",
    "name" : "Brutal",
    "description" : "Une attaque à distance avec ce trait utilise son modificateur de Force au lieu de la Dextérité sur le jet d'attaque."
  },
  {
    "key" : "noisy",
    "name" : "Bruyante",
    "description" : "Cette armure est bruyante et risque d'alerter autrui de votre présence lorsque vous utilisez l'activité d'exploration <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'IE2nThCmoyhQA0Jn', 'param__object__label': this.textContent})\">Échapper aux regards</div>. La pénalité d'armure aux tests s'applique aux tests de Discrétion, même si vous disposez du modificateur de Force requis."
  },
  {
    "key" : "caligni",
    "name" : "Caligni",
    "description" : "Ce peuple souterrain possède vision dans le noir et certains présentent le pouvoir de créer des ténèbres."
  },
  {
    "key" : "doublebarrel",
    "name" : "Canon double",
    "description" : "Cette arme possède deux canons qui sont chacun chargés séparément. Vous pouvez tirer avec les deux canons d'une arme à canon double en une seule <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> pour augmenter le dé de dégâts de l'arme d'un cran. Si l'arme possède le trait fatal, cela augmente le dé du trait fatal d'un cran."
  },
  {
    "key" : "capacity",
    "name" : "Capacité",
    "description" : "Les armes qui possèdent le trait capacité ont généralement plusieurs barillets ou chambres capables de contenir une cartouche. La capacité est toujours accompagnée d'un nombre indiquant le nombre de barillets ou de chambres. Après avoir tiré avec une arme ayant une capacité, vous pouvez sélectionner le barillet ou la chambre chargé(e) suivant(e) avec une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> qui ne nécessite pas de main libre. Chaque barillet ou chambre peut être rechargé après avoir été tiré par une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> séparée."
  },
  {
    "key" : "capacity2",
    "name" : "Capacité 2",
    "description" : ""
  },
  {
    "key" : "capacity3",
    "name" : "Capacité 3",
    "description" : ""
  },
  {
    "key" : "capacity4",
    "name" : "Capacité 4",
    "description" : ""
  },
  {
    "key" : "capacity5",
    "name" : "Capacité 5",
    "description" : ""
  },
  {
    "key" : "worncloak",
    "name" : "Cape portée",
    "description" : ""
  },
  {
    "key" : "worncape",
    "name" : "Capeline portée",
    "description" : ""
  },
  {
    "key" : "worncap",
    "name" : "Casquette portée",
    "description" : ""
  },
  {
    "key" : "catalyst",
    "name" : "Catalyseur",
    "description" : "Les objets dotés du trait catalyseur sont des consommables pour les sorts qui modifient ou amplifient des sorts spécifiques. L'activation d'un catalyseur fait partie de l'incantation du sort. Le catalyseur peut augmenter le nombre d'actions requises pour lancer le sort, comme indiqué dans l'entrée Activation du catalyseur. De plus, le sort obtient le trait manipulation si ce n'était pas déjà le cas. Comme le catalyseur devient une partie du sort, vous pouvez le sortir au cours de l'incantation du sort."
  },
  {
    "key" : "nightmare",
    "name" : "Cauchemar",
    "description" : "Les cauchemars sont des dangers uniques au Royaume de Leng. À bien des égards, les cauchemars sont des dangers qui ressemblent à une hantise et leur sinistre vérité pourrait ne pas se révéler aux victimes potentielles jusqu'à ce qu'elles découvrent que les tentatives pour les désactiver par le biais d'un exorcisme sont inefficaces."
  },
  {
    "key" : "wornbelt",
    "name" : "Ceinture portée",
    "description" : ""
  },
  {
    "key" : "celestial",
    "name" : "Céleste",
    "description" : "Les créatures qui viennent ou possèdent un lien fort avec les plans sacrés sont appelées des célestes. Les célestes peuvent survivre aux effets environnementaux de base des plans de la Sphère extérieure."
  },
  {
    "key" : "centaur",
    "name" : "Centaure",
    "description" : "Les centaures présentent une partie supérieure du corps humanoïde et une partie inférieure équine."
  },
  {
    "key" : "ceramic",
    "name" : "Céramique",
    "description" : ""
  },
  {
    "key" : "fungus",
    "name" : "Champignon",
    "description" : "Les créatures fongiques ont le trait de champignon. Elles sont distinctes des champignons normaux."
  },
  {
    "key" : "champion",
    "name" : "Champion",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Champion."
  },
  {
    "key" : "changeling",
    "name" : "Changelin",
    "description" : "Une créature possédant ce trait possède l'héritage polyvalent changelin. Les changelins sont les enfants des guenaudes et de membres d'autres ascendances humanoïdes. Une capacité avec ce trait ne peut être utilisée ou sélectionnée que par des changelins."
  },
  {
    "key" : "eachruneappliedtoaseparateitemthathaspockets",
    "name" : "Chaque rune est appliquée à un objet séparé qui possède des poches",
    "description" : ""
  },
  {
    "key" : "charauka",
    "name" : "Charau-ka",
    "description" : "Humanoïdes ressemblant à des mandrilles qui sont des combattants brutaux. Nombre de charau-ka. Nombre de charau-ka vivent à Usaro."
  },
  {
    "key" : "charm",
    "name" : "Charme",
    "description" : "Un charme est installé au sein d'un type spécifique d'objet, habituellement sur une arme, une armure ou un bouclier mais n'utilise pas d'emplacement d'amélioration. Vous ne pouvez installer qu'un seul charme à la fois dans un objet. Vous devez manier ou porter un objet pour activer le charme qui lui est attaché."
  },
  {
    "key" : "wildhunt",
    "name" : "Chasse sauvage",
    "description" : "Les créatures avec le trait Chasse sauvage ne sont jamais en dessous du niveau 14. Elles possèdent Vision dans le noir supérieure, Vision végétale, Acclimatation planaire, Regard sauvage, Coopération instinctive, une Faiblesse au fer froid, la capacité de communiquer avec les plantes et les animaux et leur propre lien spécifique de Chasse sauvage."
  },
  {
    "key" : "wornfootwear",
    "name" : "Chausses portées",
    "description" : ""
  },
  {
    "key" : "wornshoes",
    "name" : "Chaussures portées",
    "description" : ""
  },
  {
    "key" : "graveknight",
    "name" : "Chevalier sépulcre",
    "description" : ""
  },
  {
    "key" : "soulrider",
    "name" : "Chevaucheur d'âmes",
    "description" : ""
  },
  {
    "key" : "wornanklets",
    "name" : "Chevillières portées",
    "description" : ""
  },
  {
    "key" : "circus",
    "name" : "Cirque",
    "description" : ""
  },
  {
    "key" : "coagulant",
    "name" : "Coagulant",
    "description" : "Les objets alchimiques de guérison avec le trait coagulant perdent de leurefficacité lorsque plusieurs sont appliqués sur une courte période de temps. Si une créature récupère des points de vie d'un objet possédant le trait coagulant, elle est temporairement immunisée et ne peut plus obtenir de points de vie d'autres objets ayant le trait coagulant pendant 10 minutes (mais elle n'est pas immunisée contre tout autre effet venant de ces objets)."
  },
  {
    "key" : "couatl",
    "name" : "Coatl",
    "description" : ""
  },
  {
    "key" : "coda",
    "name" : "Coda",
    "description" : "Les instruments avec le trait coda fonctionnent principalement comme des bâtons et possèdent le trait bâton. Il y a deux différences : Les instruments ayant le trait coda se présentent sous la forme d'instruments de musique et ils ne peuvent être préparés que par les bardes. Comme ils ne sont pas physiquement des bâtons, vous ne pouvez pas attaquer avec un instrument ayant le trait coda, ni graver des runes d'armes dessus.\n\nLe processus de préparation d'un instrument avec le trait coda implique de jouer des parties significatives de chansons liées aux sorts dans l'instrument, qu'il s'agisse d'anciens standards ou de ceux de votre propre création. Cela laisse des réverbérations magiques dans l'instrument qui vous permettent de terminer les chansons en jouant leur coda plus tard dans la journée."
  },
  {
    "key" : "spellheart",
    "name" : "Cœur de sort",
    "description" : "Les cœurs de sort sont des objets permanents qui fonctionnent de la même manière que les talismans. Vous fixez un cœur de sort en utilisant l'activité Fixer un cœur de sort, qui est par ailleurs identique à <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'UAaQk93a30nx0nYY', 'param__object__label': this.textContent})\">Fixer un talisman</div>. La limite d'un talisman par objet est maintenue : un objet peut avoir un cœur de sort ou un talisman, mais pas les deux. Lorsque vous lancez un tour de magie à partir d'un cœur de sort, vous pouvez utiliser votre propre jet d'attaque de sort ou votre DD de sort s'il est plus élevé. La fabrication d'un cœur de sort nécessite les sorts que le cœur de sort peut lancer. Par exemple, une Couronne à cinq plumes majeure nécessite Coup de vent, Marche dans les airs et Mur de vent."
  },
  {
    "key" : "worncollar",
    "name" : "Col porté",
    "description" : ""
  },
  {
    "key" : "bonded",
    "name" : "Collé",
    "description" : ""
  },
  {
    "key" : "wornnecklace",
    "name" : "Collier porté",
    "description" : ""
  },
  {
    "key" : "combination",
    "name" : "Combiné",
    "description" : "L'arme combine à la fois une arme au corps-à-corps et une arme à feu, le tout combiné d'une manière unique et inhabituelle. Une arme combinée possède à la fois une forme ou un usage d'arme à feu et une forme ou un usage d'arme au corps-à-corps."
  },
  {
    "key" : "commander",
    "name" : "Commandant",
    "description" : "Ce trait indique des capacités de la classe de commandant."
  },
  {
    "key" : "concussive",
    "name" : "Commotion",
    "description" : "Ces armes fracassent autant qu'elles perforent. Pour déterminer la résistance ou l'immunité d'une créature aux dégâts de cette arme, vous utilisez la plus faible des résistances ou des immunités de la cible contre les dégâts perforants ou les dégâts contondants. Par exemple, si la créature est immunisée contre les dégâts perforants et ne possède aucune résistance ou immunité aux dégâts contondants, elle subit tous les dégâts d'une arme provoquant une commotion. La résistance ou l'immunité à tous les dégâts physiques ou à tous les dégâts s'applique comme à l'ordinaire."
  },
  {
    "key" : "compact",
    "name" : "Compact",
    "description" : "Vous pouvez <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'xjGwis0uaC2305pm', 'param__object__label': this.textContent})\">Lever un bouclier</div> avec votre bouclier compact à condition de disposer d'une main libre ou que vous tenez dans cette main un objet d'encombrement léger qui n'est pas une arme."
  },
  {
    "key" : "companion",
    "name" : "Compagnon",
    "description" : "Un objet avec ce trait peut être porté par un compagnon animal ou une créature comparable. Un compagnon peut porter jusqu'à deux objets investis."
  },
  {
    "key" : "skill",
    "name" : "Compétence",
    "description" : "Un don général doté du trait compétence améliore vos compétences et leurs actions ou vous confère de nouvelles actions liées à une compétence. Un don doté de ce trait peut être sélectionné quand votre classe vous confère un don de compétence ou un don général. Un don d'archétype doté du trait compétence peut être sélectionné à la place d'un don de compétence si vous vous possédez le don de dévouement de cet archétype."
  },
  {
    "key" : "complex",
    "name" : "Complexe",
    "description" : "Un danger doté de ce trait a un tour lors d'une rencontre."
  },
  {
    "key" : "composite",
    "name" : "Composite",
    "description" : "Une impulsion composite combine plusieurs éléments. Vous ne pouvez obtenir une impulsion avec le trait composite que si vos éléments kinétiques incluent tous les éléments indiqués dans les traits de l'impulsion."
  },
  {
    "key" : "composition",
    "name" : "Composition",
    "description" : "Pour lancer un tour de magie de composition ou un sort focalisé, vous utilisez un type de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'EEDElIyin4z60PXx', 'param__object__label': this.textContent})\">Représentation</div>. Si le sort comprend une représentation audible, vous pourriez réciter un poème, chanter une chanson ou prononcer un monologue dramatique. Si le sort nécessite une représentation visuelle, vous pourriez danser ou réaliser un pantomime. Vous ne pouvez lancer qu'un sort de composition par tour et vous ne pouvez en avoir qu'un seul d'actif à la fois. Si vous lancez un autre sort de composition, tous les effets actifs de votre sort de composition précédent prennent fin immédiatement."
  },
  {
    "key" : "concentrate",
    "name" : "Concentration",
    "description" : "Une action dotée de ce trait nécessite de faire appel à un degré important de concentration mentale et de discipline."
  },
  {
    "key" : "comfort",
    "name" : "Confort",
    "description" : "L'armure est si confortable que vous pouvez prendre un repos normal tout en la portant."
  },
  {
    "key" : "confusion",
    "name" : "Confusion",
    "description" : ""
  },
  {
    "key" : "summoner",
    "name" : "Conjurateur",
    "description" : "Cela indique des capacités de la classe de Conjurateur."
  },
  {
    "key" : "conrasu",
    "name" : "Conrasu",
    "description" : "Un peuple fait de force cosmique doté de conscience et logé dans des exosquelettes uniques."
  },
  {
    "key" : "consecration",
    "name" : "Consécration",
    "description" : "Un sort de consécration valorise une zone pendant une durée étendue. Une zone donnée ne peut bénéficier que d'un unique effet de consécration à la fois. Le nouvel effet tente de contrer tout effet de consécration existant en cas de chevauchement."
  },
  {
    "key" : "consumable",
    "name" : "Consommable",
    "description" : "Un objet avec ce trait ne peut être utilisé qu'une seule fois. Sauf indication contraire, il est détruit après son activation. Les objets consommables sont parfois des objets alchimiques et les objets magiques consommables sont parfois des parchemins ou des talismans. Quand un personnage crée des objets consommables, il peut les faire par lots de quatre."
  },
  {
    "key" : "expend1",
    "name" : "Consommation 1",
    "description" : ""
  },
  {
    "key" : "expend10",
    "name" : "Consommation 10",
    "description" : ""
  },
  {
    "key" : "expend2",
    "name" : "Consommation 2",
    "description" : ""
  },
  {
    "key" : "expend5",
    "name" : "Consommation 5",
    "description" : ""
  },
  {
    "key" : "contact",
    "name" : "Contact",
    "description" : "Un poison de contact est activé en l'appliquant à un objet ou directement sur la peau d'une créature vivante. La première créature à toucher l'objet affecté doit tenter un jet de sauvegarde contre le poison. Si le poison est appliqué directement, la créature doit tenter un jet de sauvegarde immédiatement, dès lorsque le poison touche sa peau. Les poisons de contact sont impossibles à appliquer à une créature via une attaque d'arme à cause la logistique pour les libérer sans vous empoisonner vous-même. Généralement, le délai d'un poison de contact est de 1 minute."
  },
  {
    "key" : "contemplative",
    "name" : "Contemplatif",
    "description" : ""
  },
  {
    "key" : "contingency",
    "name" : "Contingence",
    "description" : "Les sorts avec ce trait vous accordent une action pendant les effets du sort, généralement une réaction avec un déclencheur spécifique. Ils ont généralement une longue durée, telle que 24 heures. Vous ne pouvez avoir qu'un seul sort avec le trait contingence ou un sort de contingence actif au même moment. Si vous lancez un autre sort avec le trait contingence ou contingence, le plus récent remplace le plus ancien."
  },
  {
    "key" : "bludgeoning",
    "name" : "Contondant",
    "description" : ""
  },
  {
    "key" : "contract",
    "name" : "Contrat",
    "description" : "Un contrat est un type d'objet qui établit magiquement un accord entre plusieurs parties et accorde généralement des avantages magiques."
  },
  {
    "key" : "summon",
    "name" : "Convocation",
    "description" : "Les sorts ayant le trait convocation peuvent convoquer des créatures, typiquement des créatures possédant un trait particulier. de telles créatures peuvent être trouvées parmi les bestiaires de monstres et dans des livres similaires. Sauf indication contraire, la créature doit être courante. Elle obtient le trait convoqué et elle doit apparaître dans un espace inoccupé dans un espace suffisant pour la contenir. Le niveau le plus élevé de créature que le sort peut invoquer dépend du rang du sort. Le sort peut toujours convoquer une créature de niveau inférieur si le personnage le désire. Ces règles ne s'appliquent qu'aux sorts qui ont le trait convocation. Les autres sorts qui appellent ou invoquent des objets ou des êtres mais qui n'ont pas le trait, comme Convocation d'instrument, fonctionnent comme cela est expliqué dans le sort."
  },
  {
    "key" : "summoned",
    "name" : "Convoqué",
    "description" : "Une créature appelée par un sort ou un effet obtient le trait convoqué. Une créature convoquée ne peut ni convoquer d'autres créatures, ni créer des objets de valeur, ni lancer de sort exigeant un coût. Elle obtient le trait sbire. Si elle tente de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'aBQ8ajvEBByv45yz', 'param__object__label': this.textContent})\">Lancer un sort</div> d'un rang supérieur ou égal au sort qui l'a convoquée, celui‑ci prend le pas sur la magie de convocation avec les conséquences suivantes : le sort de la créature convoquée échoue et le sort de convocation prend fin. Autrement, la créature convoquée possède les capacités habituelles d'une créature de son espèce. Elle attaque généralement vos ennemis au mieux de ses capacités. Si vous pouvez communiquer avec elle, vous pouvez tenter de la diriger, mais c'est au MJ de déterminer dans quelle mesure elle suit vos ordres. La créature convoquée utilise ses deux actions du tour dès que vous avez fini de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'aBQ8ajvEBByv45yz', 'param__object__label': this.textContent})\">Lancer le sort</div>. Divers sorts et effets permettent de bannir une créature convoquée. Un rejeton ou une autre créature générée à partir d'une créature convoquée revient à son état non modifié (généralement un cadavre dans le cas d'un rejeton) une fois que la créature convoquée a disparu. Si la nature de cet état n'est pas claire, le MJ décide. Une créature convoquée est automatiquement bannie si elle tombe à 0 point de vie ou si le sort qui l'a appelée se termine."
  },
  {
    "key" : "copaxi",
    "name" : "Copaxi",
    "description" : "A creature with this trait is a member of the copaxi ancestry. They are a colony of genetically identical polyps with a humanoid form and coral-like exoskeleton who can manipulate gravity. An ability with this trait can be used or selected only by copaxis."
  },
  {
    "key" : "cosmic",
    "name" : "Cosmique",
    "description" : "Les créatures dotées de ce trait peuvent survivre dans le rude vide de l'espace et dans les immenses distances entre les planètes et les étoiles. Elles ne respirent pas quand elles sont dans l'espace ou dans le vide. Les créatures possédant ce trait peuvent utiliser leur Vitesse de vol normalement dans un environnement se trouvant dans le vide ou en apesanteur. À moins que la créature ne possède une capacité spécifique, comme pas de respiration, elle reste sujette aux effets qui impliquent de respirer lorsqu'elle se trouve dans une atmosphère normale."
  },
  {
    "key" : "harrowcourt",
    "name" : "Cour du Tourment",
    "description" : ""
  },
  {
    "key" : "common",
    "name" : "Courant",
    "description" : "Tout ce qui n'est pas associé à un autre trait de rareté (peu courant, rare ou unique) possède automatiquement le trait ordinaire. Cette rareté indique qu'un pouvoir, un objet ou un sort est accessible par tous les joueurs dans la mesure où ils remplissent les prérequis. Une créature qui possède cette rareté est courante et peut être convoquée à l'aide du sort de convocation approprié."
  },
  {
    "key" : "worncrown",
    "name" : "Couronne portée",
    "description" : ""
  },
  {
    "key" : "sewnintoclothing",
    "name" : "Cousu sur un vêtement",
    "description" : ""
  },
  {
    "key" : "wornheadwear",
    "name" : "Couvre-chef porté",
    "description" : ""
  },
  {
    "key" : "construct",
    "name" : "Créature artificielle",
    "description" : "Une créature artificielle est une créature animée par une force autre que la vitalité ou le vide. Les créatures artificielles sont souvent dénuées d'intelligence. Elles sont immunisées contre les dégâts de saignement, les effets de mort, la maladie, les soins, les attaques non-létales, le poison, les dégâts spirituels, de vitalité ou de vide et les états Condamné, Drainé, Fatigué, Nauséeux, Paralysé et Inconscient. En outre, elles peuvent posséder une solidité basée sur les matériaux utilisés pour les construire. Les créatures artificielles ne sont pas des créatures vivantes, ni mortes-vivantes. Lorsqu'elle est réduite à 0 point de vie, une créature artificielle est détruite."
  },
  {
    "key" : "duskwalker",
    "name" : "Crépusculaire",
    "description" : "Une créature possédant ce trait fait partie de l'héritage crépusculaire. Les crépusculaires sont des rejetons planaires imprégnés de l'énergie spirituelle des psychopompes. Une capacité avec ce trait ne peut être utilisée ou choisie que par des crépusculaires."
  },
  {
    "key" : "criticalcorrosive",
    "name" : "Critique (Corrosif)",
    "description" : ""
  },
  {
    "key" : "criticalknife",
    "name" : "Critique (Couteau)",
    "description" : ""
  },
  {
    "key" : "criticalcryo",
    "name" : "Critique (Cryo)",
    "description" : ""
  },
  {
    "key" : "criticalshock",
    "name" : "Critique (Électrocution)",
    "description" : ""
  },
  {
    "key" : "criticalflame",
    "name" : "Critique (Flammes)",
    "description" : ""
  },
  {
    "key" : "criticalmental",
    "name" : "Critique (Mental)",
    "description" : ""
  },
  {
    "key" : "criticalplasma",
    "name" : "Critique (Plasma)",
    "description" : ""
  },
  {
    "key" : "criticalbrawling",
    "name" : "Critique (Pugilat)",
    "description" : ""
  },
  {
    "key" : "criticalsonic",
    "name" : "Critique (Son)",
    "description" : ""
  },
  {
    "key" : "criticalfusion",
    "name" : "Critique fusionné",
    "description" : "Critique fusionné est un nouveau trait pour les armes combinées qui vous accorde deux options supplémentaires pour l'effet de critique spécialisé lorsque vous utilisez la version au corps-à-corps de l'arme combinée pour effectuer une attaque au corps-à-corps alors que l'arme à feu est chargée. Si vous choisissez d'utiliser l'un d'entre eux, il remplace l'effet de critique spécialisé normal de l'utilisation au corps-à-corps. Premièrement, vous pouvez décharger l'arme à feu pour créer une forte détonation et une commotion, en utilisant l'effet de critique spécialisé des armes à feu au lieu de l'effet de critique spécialisé du groupe de l'arme au corps-à-corps. Deuxièmement, vous pouvez choisir de décharger l'arme à feu pour augmenter l'élan du coup critique ou tirer sur l'ennemi lorsque vous l'attaquez au corps-à-corps, infligeant 2 dégâts supplémentaires par dé de dégâts d'arme. Ces deux options permettent de décharger l'arme à feu, ce qui signifie généralement que vous devrez la recharger avant de tirer à nouveau."
  },
  {
    "key" : "trip",
    "name" : "Croc-en-jambe",
    "description" : "Vous pouvez utiliser cette arme pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'ge56Lu1xXVFYUnLP', 'param__object__label': this.textContent})\">faire un Croc-en-jambe</div> avec la compétence Athlétisme même si vous n'avez pas de main libre. Ce trait utilise l'allonge de l'arme (si elle est différente de la vôtre) et ajoute le bonus d'objet de l'arme aux jets d'attaque en tant que bonus d'objet au test d'Athlétisme. Si vous obtenez un échec critique à un test pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'ge56Lu1xXVFYUnLP', 'param__object__label': this.textContent})\">faire un Croc-en-jambe</div> avec l'arme, vous pouvez lâcher cette dernière pour subir les effets d'un échec au lieu de ceux d'un échec critique."
  },
  {
    "key" : "rangedtrip",
    "name" : "Croc-en-jambe à distance",
    "description" : "Cette arme peut servir à <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'ge56Lu1xXVFYUnLP', 'param__object__label': this.textContent})\">faire un Croc-en-jambe</div> avec la compétence Athlétisme à une distance égale au premier facteur de portée de l'arme. Le test de compétence subit une pénalité de circonstances de –2. Vous pouvez ajouter le bonus d'objet du jet d'attaque comme bonus à ce test. Comme lorsque vous faites un <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'ge56Lu1xXVFYUnLP', 'param__object__label': this.textContent})\">Croc-en-jambe</div> avec une arme au corps-à-corps, une arme dotée de ce trait n'inflige aucun dégât lorsqu'elle est utilisée pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'ge56Lu1xXVFYUnLP', 'param__object__label': this.textContent})\">faire un Croc-en-jambe</div>."
  },
  {
    "key" : "cycle",
    "name" : "Cycle",
    "description" : "Les actions avec le trait cycle changent votre résonance stellaire actuelle pour son état opposé. Lorsque vous accomplissez une action dotée de ce trait, vous tirez avantage de l'effet supplémentaire de votre résonance actuelle si l'action avait le trait en résonance, mais une fois que vous terminez l'action, votre résonance change pour sa contrepartie (graviton si vous étiez en résonance avec le photon avant d'accomplir l'action ou vice versa)."
  },
  {
    "key" : "daemon",
    "name" : "Daémon",
    "description" : "Famille de fiélons apparus sur le plan désolé d'Abaddon, la plupart des daémons sont irrémédiablement impies. Ils possèdent généralement vision dans le noir et une faiblesse contre le saint."
  },
  {
    "key" : "darvakka",
    "name" : "Darvakka",
    "description" : "Créatures mortes-vivantes entropiques déformées par le Nébulmonde et le Vide."
  },
  {
    "key" : "resilient",
    "name" : "De résilience",
    "description" : "Cette armure a été développée avec plusieurs systèmes défensifs et de recalibration intégrés. En portant cette armure, vous obtenez un bonus d'objet aux jets de sauvegarde égal à la valeur indiquée."
  },
  {
    "key" : "overflow",
    "name" : "Débordement",
    "description" : "Les impulsions puissantes épuisent temporairement l'énergie de votre portail kinétique. Lorsque vous utilisez une impulsion qui possède le trait débordement, votre aura kinétique se désactive jusqu'à ce que vous la revitalisiez (généralement avec <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'g8QrV39TmZfkbXgE', 'param__object__label': this.textContent})\">Canaliser les éléments</div>). Le fait d'épuiser votre élément de façon aussi importante est éprouvant et, par conséquent, vous ne pouvez utiliser qu'une seule impulsion de débordement par round, même si vous réactivez votre portail kinétique."
  },
  {
    "key" : "tearing",
    "name" : "Déchirant",
    "description" : "Le tranchant de cette arme comporte des dents incurvées qui laissent des blessures sanguinolentes. Quand vous touchez une créature avec cette arme, elle inflige 1 dégât de saignement supplémentaire. Cela passe à 2 dégâts de saignement si l'arme dispose d'une rune de frappe supérieure."
  },
  {
    "key" : "areadamage",
    "name" : "Dégâts de zone",
    "description" : ""
  },
  {
    "key" : "razing",
    "name" : "Démolition",
    "description" : "Les armes de démolition sont particulièrement efficaces pour endommager les objets, les structures et les véhicules. Lorsque vous infligez des dégâts à un objet (y compris les boucliers et les objets animés), une structure ou un véhicule avec une arme de démolition, l'objet subit un montant de dégâts supplémentaires égal au double du nombre de dés de dégâts de l'arme."
  },
  {
    "key" : "demon",
    "name" : "Démon",
    "description" : "Famille de fiélons, les démons viennent ou remontent à leurs origines jusqu'aux Failles extérieures. La plupart sont irrémédiablement impies et possèdent vision dans le noir et des faiblesses contre le fer froid et le saint."
  },
  {
    "key" : "breakdown",
    "name" : "Démontable",
    "description" : "Cette arme peut être démontée en plusieurs petits morceaux. Lorsqu'elle est démontée, l'arme est traitée comme un petit objet avec un encombrement faible. Démonter ou réassembler une arme démontée est une activité à 3 actions qui est dotée du trait manipulation et nécessite deux mains."
  },
  {
    "key" : "mindless",
    "name" : "Dénué d'intelligence",
    "description" : "Une créature dénuée d'intelligence ne possède des des attributs mentaux rudimentaires ou bien a été programmée. La plupart, voire tous ses modificateurs d'attributs mentaux, sont de -5. Une telle créature est immunisée contre tous les effets mentaux."
  },
  {
    "key" : "move",
    "name" : "Déplacement",
    "description" : "Une action dotée de ce trait consiste en un déplacement d'un espace à un autre."
  },
  {
    "key" : "foldaway",
    "name" : "Déployable",
    "description" : "Ce bouclier peut se plier sous une forme plus petite attachée à un gantelet pour plus de stabilité et pour faciliter les déplacements. Vous pouvez utiliser une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> pour déployer ou replier le bouclier. Lorsqu'il est déployé, vous pouvez Lever le bouclier tant que vous avez cette main libre ou que vous tenez un objet d'Encombrement léger qui ne soit pas une arme dans cette main. Le bouclier empêche l'utilisation de votre main lorsqu'il est déployé. Même si vous pouvez toujours tenir des objets dans cette main, vous ne pouvez pas brandir d'armes dans cette main, faire fonctionner quoi que ce soit qui nécessite deux mains ni attaquer avec le gantelet.\n\nUn bouclier déployable doit être attaché à un gantelet pour être stable. Il peut être fixé à un objet en y passant 10 minutes et un test d'artisanat DD 10 réussi. Cela inclut le temps nécessaire pour retirer le bouclier d'un gantelet précédent, si nécessaire. Si le gantelet est détruit, le bouclier déployable peut généralement être récupéré. La nature déployable du bouclier rend impossible de lui fixer une arme."
  },
  {
    "key" : "dero",
    "name" : "Dero",
    "description" : "Cette famille d’humanoïdes sont les descendants de créatures féeriques qui sont tombées dans les ténèbres et la confusion après avoir été abandonnées en Ombreterre. Ils sont immunisés contre la confusion et vulnérables à la lumière du soleil."
  },
  {
    "key" : "disarm",
    "name" : "Désarmer",
    "description" : "Vous pouvez utiliser cette arme pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'Dt6B1slsBy8ipJu9', 'param__object__label': this.textContent})\">Désarmer</div> avec la compétence Athlétisme, même si vous n'avez pas de main libre. Ce trait utilise l'allonge de l'arme (si elle est différente de la vôtre) et ajoute le bonus d'objet de l'arme aux jets d'attaque (le cas échéant) en tant que bonus d'objet au test d'Athlétisme. Si vous obtenez un échec critique à un test pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'Dt6B1slsBy8ipJu9', 'param__object__label': this.textContent})\">Désarmer</div> en utilisant l'arme, vous pouvez lâcher cette dernière pour subir les effets d'un échec au lieu de ceux d'un échec critique. Même avec un succès critique, vous avez toujours besoin d'une main libre si vous voulez prendre l'objet."
  },
  {
    "key" : "geniekin",
    "name" : "Descendant de génie",
    "description" : "Un terme générique pour les descendants planaires issus d'êtres des plans Élémentaires."
  },
  {
    "key" : "destiny",
    "name" : "Destinée",
    "description" : "Le trait destinée indique le premier don dans une destinée mythique. Vous devez être un personnage mythique de niveau 12 pour choisir une destinée et ne pouvez pas prendre de dons ultérieurs dans cette destinée mythique sans avoir pris d'abord le don de destinée."
  },
  {
    "key" : "detection",
    "name" : "Détection",
    "description" : "Les effets possédant ce trait tentent de déterminer la présence ou l'emplacement d'une personne, d'un objet ou d'une aura."
  },
  {
    "key" : "twohand",
    "name" : "Deux-mains",
    "description" : "Cette arme peut être maniée à deux mains. Cela change le dé de dégâts de votre arme à la valeur indiquée. Ce changement s'applique à tous les dés de dégâts de l'arme, tels que ceux provenant de runes de frappe."
  },
  {
    "key" : "twohandd10",
    "name" : "Deux-mains d10",
    "description" : ""
  },
  {
    "key" : "twohandd12",
    "name" : "Deux-mains d12",
    "description" : ""
  },
  {
    "key" : "twohandd6",
    "name" : "Deux-mains d6",
    "description" : ""
  },
  {
    "key" : "twohandd8",
    "name" : "Deux-mains d8",
    "description" : ""
  },
  {
    "key" : "deviant",
    "name" : "Déviant",
    "description" : "Ce trait décrit des capacités surnaturelles ou paranormales étranges."
  },
  {
    "key" : "spelldeflection",
    "name" : "Déviation de sort",
    "description" : ""
  },
  {
    "key" : "deflectingbludgeoning",
    "name" : "Dévier contondant",
    "description" : ""
  },
  {
    "key" : "deflectingpiercing",
    "name" : "Dévier perforant",
    "description" : ""
  },
  {
    "key" : "deflectingphysicalranged",
    "name" : "Dévier physiques à distance",
    "description" : ""
  },
  {
    "key" : "deflectingslashing",
    "name" : "Dévier tranchant",
    "description" : ""
  },
  {
    "key" : "dedication",
    "name" : "Dévouement",
    "description" : "Chaque don de dévouement d'archétype représente l'effort que votre personnage a fourni pour apprendre un nouvel ensemble de capacités, lui rendant impossible de diviser son attention et de poursuivre un autre archétype en même temps. Une fois que vous avez choisi un don de dévouement, vous ne pouvez choisir un don de dévouement différent jusqu'à ce que vous terminiez votre dévouement en prenant deux autres dons de votre archétype actuel. Vous ne pouvez réapprendre un don de dévouement tant que vous avez d'autres dons de cet archétype."
  },
  {
    "key" : "dhampir",
    "name" : "Dhampir",
    "description" : "Une créature possédant ce trait possède l'héritage polyvalent dhampir. Ces hunamoïdes sont les rejetons de vampires et de membres d'autres ascendances."
  },
  {
    "key" : "devil",
    "name" : "Diable",
    "description" : "Famille de fiélons venant de l'enfer, la plupart des diables sont irrémédiablement impies. Ils possèdent généralement vision dans le noir supérieure, une immunité au feu, maîtrisent la télépathie et présentent une faiblesse contre le saint."
  },
  {
    "key" : "seadevil",
    "name" : "Diable des mers",
    "description" : "Humanoïdes maléfiques vivant dans les océans, les diables de mer ont généralement une vision dans le noir et perception des ondes."
  },
  {
    "key" : "dinosaur",
    "name" : "Dinosaure",
    "description" : "Ces reptiles ont survécu aux temps préhistoriques."
  },
  {
    "key" : "directive",
    "name" : "Directive",
    "description" : "Les actions dotées de ce trait sont des ordres spéciaux qui offrent des avantages à vos alliés s'ils les suivent. Vos alliés doivent pouvoir être capables de vous percevoir pour bénéficier de vos directives. Cette action possède le trait audible ou visuel selon la manière dont vous inspirez vos alliés."
  },
  {
    "key" : "disharmony",
    "name" : "Discordance",
    "description" : "Les actions ayant le trait discordance changent votre résonance stellaire actuelle en étant hors résonance. Lorsque vous accomplissez une action dôtée de ce trait, vous bénéficiez de l'effet supplémentaire de votre résonance actuelle si l'action a le trait en résonance, mais une fois que vous avez terminé l'action, vous devenez hors résonance."
  },
  {
    "key" : "scatter",
    "name" : "Dispersion",
    "description" : "Cette arme tire de la grenaille en un large éventail. L'arme de dispersion est toujours accompagnée d'une zone qui indique le rayon de l'éventail. En cas de succès, la cible principale des attaques avec une arme de dispersion subit les dégâts indiqués et la cible et toutes les autres créatures situées dans le rayon indiqué autour d'elle subissent 1 point de dégâts d'éclaboussure par dé de dégâts de l'arme."
  },
  {
    "key" : "scatter5",
    "name" : "Dispersion 1,5 m",
    "description" : ""
  },
  {
    "key" : "scatter10",
    "name" : "Dispersion 3 m",
    "description" : ""
  },
  {
    "key" : "scatter15",
    "name" : "Dispersion 4,5 m",
    "description" : ""
  },
  {
    "key" : "scatter20",
    "name" : "Dispersion 6 m",
    "description" : ""
  },
  {
    "key" : "concealable",
    "name" : "Dissimulable",
    "description" : "Cette arme est conçue pour passer inaperçue ou être facilement dissimulée. Vous bénéficiez d'un bonus de circonstances de +2 aux tests de Discrétion et aux tests de dissimulation d'une arme dotée de ce trait."
  },
  {
    "key" : "fleshwarp",
    "name" : "Distordu",
    "description" : "Un humanoïde transformé si complètement par des forces extérieues qu'il constitue désormais une ascendance unique."
  },
  {
    "key" : "div",
    "name" : "Div",
    "description" : "Les divs sont une famille de fiélons créés à partir des esprits de génies maléfiques dans la désolation d’Abaddon. La plupart des divs sont neutres mauvais. Ils ont généralement une vision dans le noir supérieure et une faiblesse contre le fer froid et les dégâts bons."
  },
  {
    "key" : "divine",
    "name" : "Divin",
    "description" : "Cette magie provient de la tradition divine, puisant le pouvoir de divinités ou de sources similaires. Tout ce qui possède ce trait est magique. Une créature possédant ce trait est principalement constituée ou présente un fort lien avec la magie divine."
  },
  {
    "key" : "dragon",
    "name" : "Dragon",
    "description" : "Les dragons sont des créatures reptiliennes, souvent ailées ou avec le pouvoir de voler. La plupart peuvent souffler de l'énergie magique et ils sont immunisés contre le sommeil et la paralysie."
  },
  {
    "key" : "dragonkin",
    "name" : "Dragonkin",
    "description" : ""
  },
  {
    "key" : "dragonet",
    "name" : "Dragonnet",
    "description" : ""
  },
  {
    "key" : "training",
    "name" : "Dressage",
    "description" : "Une arme de dressage est conçue pour être utilisée lors de l'entraînement d'un animal en vue de participer au combat en identifiant la cible que l'animal doit attaquer. <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frapper</div> une créature avec une arme de dressage donne à votre compagnon animal ou à votre animal lié un bonus de circonstances de +1 à son prochain jet d'attaque contre cette cible."
  },
  {
    "key" : "drift",
    "name" : "Drift",
    "description" : ""
  },
  {
    "key" : "drug",
    "name" : "Drogue",
    "description" : "Un objet avec ce trait est une drogue, un poison qui apporte des bénéfices à court terme en plus d'effets secondaires dommageables et de conséquences à long terme. Chaque fois qu'une créature utilise une drogue donnée elle doit aussi lancer un jet de sauvegarde contre l'addiction à cette drogue."
  },
  {
    "key" : "dromaar",
    "name" : "Dromaar",
    "description" : "Une créature disposant de ce trait possède l'héritage polyvalent dromaar. Les dromaars sont une ascendance mixte, incluant les orcs ou d'autres dromaars. Une capacité avec cette caractéristique ne peut être utilisée ou sélectionnée que par des dromaars."
  },
  {
    "key" : "drow",
    "name" : "Drow",
    "description" : ""
  },
  {
    "key" : "druid",
    "name" : "Druide",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Druide."
  },
  {
    "key" : "water",
    "name" : "Eau",
    "description" : "Les effets dotés du trait eau permettent de manipuler ou de conjurer de l'eau. Ceux qui permettent de manipuler de l'eau n'ont aucun effet dans une zone dépourvue d'eau. Les créatures dotées de ce trait sont essentiellement constituées d'eau ou ont une connexion avec cet élément magique."
  },
  {
    "key" : "splash",
    "name" : "Éclaboussure",
    "description" : "Certains armes et effets, tels que les bombes alchimiques, possèdent le trait éclaboussure. Lorsque vous utilisez une arme ou un effet avec le trait éclaboussure, vous n'ajoutez pas votre modificateur de Force aux jets de dégâts (même si l'objet n'a pas le trait bombe). Une arme ou un effet à éclaboussure inflige des dégâts d'éclaboussure indiqués à la cible en cas d'échec, de succès ou de succès critique ainsi qu'à toutes les autres créatures situées à moins de 1,50 mètre de la cible en cas de succès ou de succès critique. En cas d'échec critique, l'arme ou l'effet est entièrement manqué, n'infligeant aucun dégât. Ajoutez des dégâts d'éclaboussure aux dégâts initiaux contre la cible avant d'appliquer la résistance ou la faiblesse de la cible. Vous ne multipliez pas les dégâts d'éclaboussure en cas de coup critique."
  },
  {
    "key" : "splash10",
    "name" : "Éclaboussure (3m)",
    "description" : "Quand vous utilisez une arme de jet dotée du trait éclaboussure 3m, vous n'ajoutez pas votre modificateur de Force au jet de dégâts. Si une attaque dotée du trait éclaboussure se solde par un échec, un succès ou un succès critique, toutes les créatures dans un rayon de 3 m autour de la cible (y compris cette dernière) reçoivent les dégâts d'éclaboussure indiqués. Sur un échec (mais pas un échec critique), la cible de l'attaque reçoit tout de même les dégâts d'éclaboussure. Ajoutez les dégâts d'éclaboussure aux dégâts initiaux infligés à la cible avant d'appliquer ses résistances ou ses faiblesses. Les dégâts d'éclaboussure ne se multiplient pas sur un coup critique."
  },
  {
    "key" : "misfortuneeffects",
    "name" : "Effets d'infortune",
    "description" : ""
  },
  {
    "key" : "eidolon",
    "name" : "Eidolon",
    "description" : "Une créature dotée de ce trait est l'eidolon d'un Conjurateur. Un objet doté de ce trait peut être porté par un eidolon. Un eidolon peut avoir jusqu'à deux objets investis."
  },
  {
    "key" : "processed",
    "name" : "Élaboré",
    "description" : "Un consommable alchimique avec le trait composé peut être créé avec <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'yzNJgwzV9XqEhKc6', 'param__object__label': this.textContent})\">Alchimie rapide</div> mais est trop compliqué pour être créé avec une unique action."
  },
  {
    "key" : "elebrian",
    "name" : "Elebrian",
    "description" : ""
  },
  {
    "key" : "electricity",
    "name" : "Électricité",
    "description" : "Les effets qui possèdent ce trait infligent des dégâts d'électricité. Une créature dotée de ce trait a une connexion magique avec l'électricité."
  },
  {
    "key" : "elemental",
    "name" : "Élémentaire",
    "description" : "Ces créatures sont directement liées à un élément et originaires des plans élémentaires. Les élémentaires n'ont pas besoin de respirer."
  },
  {
    "key" : "elf",
    "name" : "Elfe",
    "description" : "Une créature avec ce trait est un membre de l'ascendance elfe. Les elfes sont un peuple mystérieux avec des traditions magiques et académiques riches et possèdent typiquement une vision nocturne. Une capacité avec ce trait peut être utilisée ou sélectionnées seulement pas les elfes. Une arme avec ce trait est créée et utilisée par les elfes."
  },
  {
    "key" : "elixir",
    "name" : "Élixir",
    "description" : "Les élixirs sont des liquides alchimiques qui s'utilisent en se buvant."
  },
  {
    "key" : "envoy",
    "name" : "Émissaire",
    "description" : ""
  },
  {
    "key" : "emotion",
    "name" : "Émotion",
    "description" : "Cet effet altère les émotions d'une créature. Les effets qui possèdent ce trait possèdent toujours le trait mental. Certaines créatures qui ont subi un entraînement spécial ou celles qui sont douées d'une intelligence mécanique ou artificielle sont immunisées contre les effets d'émotion."
  },
  {
    "key" : "attuned",
    "name" : "En résonance",
    "description" : "Vous ne pouvez pas utiliser de capacités avec le trait en résonance lorsque vous êtes hors résonance. Nombre de capacités en résonance nécessitent que vous soyez en résonance avec les photons ou avec les gravitons alors que d'autres vous confèrent des avantages supplémentaires en fonction de votre état actuel de résonance stellaire."
  },
  {
    "key" : "censer",
    "name" : "Encensoir",
    "description" : "Les encensoirs sont des récipients décoratifs, souvent en métal ou en céramique, dans lesquels on brûle de l'encens. Un objet doté du trait encensoir doit être rempli d'encens pour être activé, ce qui allume l'encens et fait sortir un nuage de fumée de l'encensoir."
  },
  {
    "key" : "hindering",
    "name" : "Encombrante",
    "description" : "Cette armure est si lourde et encombrante qu'elle vous ralentit quoi qu'il arrive. Vous subissez une pénalité de -1,5 m à toutes vos vitesses (jusqu'à un minimum de 1,5 m). Cette pénalité est distincte et s'ajoute à la pénalité de Vitesse de l'armure et vous affecte même si votre Force ou une capacité vous permet de réduire ou d'ignorer la pénalité de Vitesse de l'armure."
  },
  {
    "key" : "stamina",
    "name" : "Endurance",
    "description" : ""
  },
  {
    "key" : "energy",
    "name" : "Énergie",
    "description" : ""
  },
  {
    "key" : "investigator",
    "name" : "Enquêteur",
    "description" : "Cela indique les capacités de la classe d'enquêteur."
  },
  {
    "key" : "sorcerer",
    "name" : "Ensorceleur",
    "description" : "Ce trait caractérise les capacités liées à la classe d'ensorceleur."
  },
  {
    "key" : "entucolony",
    "name" : "Entu Colony",
    "description" : ""
  },
  {
    "key" : "environmental",
    "name" : "Environnemental",
    "description" : "Un danger doté de ce trait est un élément du monde naturel dangereux, comme des sables mouvants ou une vase nocive."
  },
  {
    "key" : "wornepaulet",
    "name" : "Épaulettes portés",
    "description" : ""
  },
  {
    "key" : "trial",
    "name" : "Épreuve",
    "description" : ""
  },
  {
    "key" : "wandering",
    "name" : "Errant",
    "description" : "Errant identifie les dons animistes harmonisés à des types particuliers d'apparitions. Ces dons nécessitent que vous soyez harmonisé à une apparition qui corresponde à leurs prérequis lorsque vous les sélectionnez et représentent les connaissances et la capacité tirées de ce lien spécifique. Quand vous accomplissez vos préparatifs quotidiens, vous pouvez réapprendre n'importe quel don errant que vous connaissez pour l'échanger contre n'importe quel autre don errant disponible au niveau auquel vous avez pris le don échangé (y compris les dons errants de niveau inférieur, comme à l'ordinaire). Vous devez remplir tous les autres prérequis de ce nouveau don."
  },
  {
    "key" : "climbing",
    "name" : "Escalade",
    "description" : "La main qui manie l'arme est disponible pour Grimper."
  },
  {
    "key" : "esoterica",
    "name" : "Ésotérique",
    "description" : "Le trait ésotérique est présent dans de nombreux dons et capacités de classe du thaumaturge qui intègrent les divers talismans, bibelots surnaturels et autres objets que vous portez sur vous. Les capacités qui ont le trait ésotérique exigent que vous soyez en possession de votre ésotérique pour les utiliser. Normalement, vous êtes censé toujours avoir votre ésotérique sur vous, mais dans certaines circonstances rares, il se peut que vous ne l'ayez pas sous la main ou que votre équipement vous soit retiré."
  },
  {
    "key" : "ethereal",
    "name" : "Éthéré",
    "description" : "Les créatures éthérées sont natives du plan Éthéré. Elles peuvent survivre aux effets environnementaux de base du plan Éthéré."
  },
  {
    "key" : "evolution",
    "name" : "Évolution",
    "description" : "Les dons avec ce trait affectent votre eidolon à votre place, en leur accordant typiquement des capacités physiques supplémentaires."
  },
  {
    "key" : "exemplar",
    "name" : "Exalté",
    "description" : "Cela indique des capacités de la classe d'exalté."
  },
  {
    "key" : "expandable",
    "name" : "Expansible",
    "description" : "Un objet avec le trait expansible s'agrandit pour atteindre une taille spécifique lorsqu'il est activé. Sauf indication contraire, cet espace doit être adjacent à vous et sur le sol et l'objet doit avoir suffisamment d'espace libre pour s'étendre, sinon l'activation n'a aucun effet. Lorsque l'effet prend fin, l'objet expansible se désintègre s'il s'agit d'un consommable ou reprend sa taille normale s'il ne s'agit pas d'un consommable."
  },
  {
    "key" : "experiment",
    "name" : "Expérimental",
    "description" : "Une cryptide expérimentale a été modifiée à dessein par le biais de l'alchimie, de l'ingénierie, de la magie ou d'un rituel pour contenir un certain degré de composants de créature artificielle. Bien que puissant, le processus est instable et imparfait."
  },
  {
    "key" : "exploration",
    "name" : "Exploration",
    "description" : "Une activité dotée de ce trait se déroule en plus d'un tour et ne peut généralement être entreprise que pendant le mode exploration."
  },
  {
    "key" : "exposed",
    "name" : "Exposé",
    "description" : "Cette armure n'est pas dôtée de protections environnementales. Toutes les armures de Pathfinder ont le trait exposé."
  },
  {
    "key" : "extradimensional",
    "name" : "Extradimensionnel",
    "description" : "Cet effet ou objet crée un espace extradimensionnel. Un effet extradimensionnel placé dans un autre espace extradimensionnel cesse de fonctionner jusqu'à ce qu'il en soit retiré."
  },
  {
    "key" : "ghost",
    "name" : "Fantôme",
    "description" : "Les âmes perdues qui hantent le monde en tant que morts-vivants intangibles sont appelées des fantômes."
  },
  {
    "key" : "phantom",
    "name" : "Fantôme",
    "description" : "Un ectoplasme est une âme qui a divergé de la rivière des Âmes sur le plan Éthéré avant d'être jugé. Ils gardent généralement la mémoire de leur vie avant la mort mais ne sont pas des morts-vivants."
  },
  {
    "key" : "fatal",
    "name" : "Fatal",
    "description" : "Le trait fatal inclut un type de dé donné. En cas de coup critique, l'arme utilise le dé de dégâts du trait fatal au lieu du dé normal, et l'arme ajoute un dé de dégâts supplémentaire du même type."
  },
  {
    "key" : "fatald10",
    "name" : "Fatal d10",
    "description" : ""
  },
  {
    "key" : "fatald12",
    "name" : "Fatal d12",
    "description" : ""
  },
  {
    "key" : "fatald8",
    "name" : "Fatal d8",
    "description" : ""
  },
  {
    "key" : "fey",
    "name" : "Fée",
    "description" : "Les créatures du Premier monde sont appelées des fées."
  },
  {
    "key" : "catfolk",
    "name" : "Félide",
    "description" : "Une créature ayant ce trait est un membre de l'ascendance des hommes-félins. Les hommes-félins sont des humanoïdes présentant des caractéristiques félines."
  },
  {
    "key" : "coldiron",
    "name" : "Fer froid",
    "description" : ""
  },
  {
    "key" : "wornhorseshoes",
    "name" : "Fers à cheval portés",
    "description" : ""
  },
  {
    "key" : "fetchling",
    "name" : "Fetchelin",
    "description" : "Une créature avec ce trait est un membre de l'ascendance fetchelin. Les fetchelins ont autrefois été des humains, mais des générations passées sur le Nébulmonde les ont transformés."
  },
  {
    "key" : "fire",
    "name" : "Feu",
    "description" : "Les effets dotés du trait feu infligent des dégâts de feu ou permettent de créer ou manipuler du feu. Ceux qui manipulent du feu n'ont aucun effet dans une zone dépourvue de feu. Les créatures dotées de ce trait sont essentiellement constituées de feu ou ont une connexion avec cet élément magique."
  },
  {
    "key" : "fiend",
    "name" : "Fiélon",
    "description" : "Les créatures qui viennent ou ont un lien fort avec les plans impies sont appelées des fiélons. Les fiélons peuvent survivre aux effets environnementaux de base des plans de la Sphère extérieure."
  },
  {
    "key" : "figurehead",
    "name" : "Figure de proue",
    "description" : "Si de nombreux navires sont ornés de sculptures décoratives, les équipages audacieux se procurent parfois des figures de proue magiques pour leurs vaisseaux."
  },
  {
    "key" : "finesse",
    "name" : "Finesse",
    "description" : "Vous pouvez utiliser votre modificateur de Dextérité à la place de votre modificateur de Force pour les jets d'attaque avec cette arme de corps-à-corps. Vous utilisez toujours votre modificateur de Force pour calculer les dégâts."
  },
  {
    "key" : "finite",
    "name" : "Fini",
    "description" : "Les plans avec ce trait consistent en un montant limité d'espace."
  },
  {
    "key" : "affixedtomagicalstaff",
    "name" : "Fixé à un bâton magique",
    "description" : ""
  },
  {
    "key" : "affixedtoashield",
    "name" : "Fixé à un bouclier",
    "description" : ""
  },
  {
    "key" : "affixedtoheadgear",
    "name" : "Fixé à un couvre-chef",
    "description" : ""
  },
  {
    "key" : "affixedtoharness",
    "name" : "Fixé à un harnais",
    "description" : ""
  },
  {
    "key" : "affixedtoinstrument",
    "name" : "Fixé à un instrument",
    "description" : ""
  },
  {
    "key" : "affixedtowall",
    "name" : "Fixé à un mur",
    "description" : ""
  },
  {
    "key" : "affixedtoloadbearingwallorpillar",
    "name" : "Fixé à un mur support ou pilier de charge",
    "description" : ""
  },
  {
    "key" : "affixedtounarmoreditem",
    "name" : "Fixé à un objet de défense à mains nues",
    "description" : ""
  },
  {
    "key" : "affixedtoobjectorstructure",
    "name" : "Fixé à un objet ou une structure",
    "description" : ""
  },
  {
    "key" : "affixedtocrossboworfirearm",
    "name" : "Fixé à une arbalète ou une arme à feu",
    "description" : ""
  },
  {
    "key" : "affixedtoweapon",
    "name" : "Fixé à une arme",
    "description" : ""
  },
  {
    "key" : "affixedtoarangedweapon",
    "name" : "Fixé à une arme à distance",
    "description" : ""
  },
  {
    "key" : "affixedtofirearm",
    "name" : "Fixé à une arme à feu",
    "description" : ""
  },
  {
    "key" : "affixedtoatwohandedfirearmorcrossbow",
    "name" : "Fixé à une arme à feu à deux mains ou une arbalète",
    "description" : ""
  },
  {
    "key" : "affixedtoaonehandedfirearmorhandcrossbow",
    "name" : "Fixé à une arme à feu à une main ou une arbalète de poing",
    "description" : ""
  },
  {
    "key" : "affixedtofirearmwiththekickbacktrait",
    "name" : "Fixé à une arme à feu avec le trait recul",
    "description" : ""
  },
  {
    "key" : "affixedtofirearmwithareloadof1",
    "name" : "Fixé à une arme à feu avec Rechargement de 1",
    "description" : ""
  },
  {
    "key" : "affixedtomeleeweapon",
    "name" : "Fixé à une arme au corps-à-corps",
    "description" : ""
  },
  {
    "key" : "attachedtomeleeweapon",
    "name" : "Fixé à une arme au corps-à-corps",
    "description" : ""
  },
  {
    "key" : "affixedtothrownweapon",
    "name" : "Fixé à une arme de jet",
    "description" : ""
  },
  {
    "key" : "affixedtoametalweapon",
    "name" : "Fixé à une arme métallique",
    "description" : ""
  },
  {
    "key" : "affixedtometalweapon",
    "name" : "Fixé à une arme métallique",
    "description" : ""
  },
  {
    "key" : "affixedtoashieldorweapon",
    "name" : "Fixé à une arme ou un bouclier",
    "description" : ""
  },
  {
    "key" : "affixedtoaslashingweapon",
    "name" : "Fixé à une arme tranchante",
    "description" : ""
  },
  {
    "key" : "affixedtoarmorshieldorweapon",
    "name" : "Fixé à une arme, une armure ou un bouclier",
    "description" : ""
  },
  {
    "key" : "affixedtoarmor",
    "name" : "Fixé à une armure",
    "description" : ""
  },
  {
    "key" : "affixedtomediumheavymetalarmor",
    "name" : "Fixé à une armure métallique intermédiaire ou lourde",
    "description" : ""
  },
  {
    "key" : "affixedtomediumheavyarmor",
    "name" : "Fixé à une armure moyenne ou lourde",
    "description" : ""
  },
  {
    "key" : "affixedtoarmorortravelersclothing",
    "name" : "Fixé à une armure ou à des vêtements d'explorateur",
    "description" : ""
  },
  {
    "key" : "affixedtoarmororaweapon",
    "name" : "Fixé à une armure ou à une arme",
    "description" : ""
  },
  {
    "key" : "affixedtometalarmororaweapon",
    "name" : "Fixé à une armure ou à une arme métallique",
    "description" : ""
  },
  {
    "key" : "affixedtonmarmororaweapon",
    "name" : "Fixé à une armure ou à une arme non métallique",
    "description" : ""
  },
  {
    "key" : "affixedtocreature",
    "name" : "Fixé à une créature",
    "description" : ""
  },
  {
    "key" : "affixedtoinnovation",
    "name" : "Fixé à une innovation",
    "description" : ""
  },
  {
    "key" : "affixedtostructureobjectorcreature",
    "name" : "Fixé à une structure, un objet ou une créature",
    "description" : ""
  },
  {
    "key" : "affixedtoground",
    "name" : "Fixé au sol",
    "description" : ""
  },
  {
    "key" : "affixedtogroundin10ftradius",
    "name" : "Fixé au sol dans quatre espaces le long d'un cercle de 3 m de rayon",
    "description" : ""
  },
  {
    "key" : "affixedtogroundin20ftradius",
    "name" : "Fixé au sol dans quatre espaces le long d'un cercle de 6 m de rayon",
    "description" : ""
  },
  {
    "key" : "affixedorheldinonehand",
    "name" : "Fixé ou tenu à 1 main",
    "description" : ""
  },
  {
    "key" : "focus",
    "name" : "Focalisation",
    "description" : "Les sorts focalisés sont un type spécial de sort obtenu directement par une branche d'étude, une divinité ou d'une autre source spécifique. Vous ne pouvez apprendre des sorts focalisés que grâce à des capacités de classe ou des dons de classe spéciales, plutôt que de les choisir à partir d'une liste de sorts. De plus, vous lancez des sorts focalisés en utilisant une réserve spéciale de Points de focalisation. Vous ne pouvez pas préparer un sort focalisé dans un emplacement de sort ni utiliser des emplacements de sort pour lancer des sorts focalisés. De la même manière, vous ne pouvez pas dépenser vos points de focalisation pour lancer des sorts qui ne sont pas des sorts focalisés."
  },
  {
    "key" : "focused",
    "name" : "Focalisé",
    "description" : "Un objet doté de ce trait peut vous accorder un point de focalisation supplémentaire. Ce point est séparé de votre réserve de focalisation et n'est pas comptabilisé dans votre maximum de points de focalisation. Vous profitez de cet avantage uniquement si vous avez une réserve de focalisation et le point peut s'accompagner de restrictions quant à son utilisation. Vous ne pouvez pas gagner plus de 1 point de focalisation par jour grâce à vos objets focalisés."
  },
  {
    "key" : "fonqugon",
    "name" : "Fonqugon",
    "description" : "A creature with this trait is a member of the fonqugon ancestry. They are multi-brained oozes who value intelligence and environmental stewardship. An ability with this trait can be used or selected only by fonqugons."
  },
  {
    "key" : "force",
    "name" : "Force",
    "description" : "Les effets qui possèdent ce trait infligent des dégâts de force ou créent des objets faits de force magique pure."
  },
  {
    "key" : "formian",
    "name" : "Formien",
    "description" : "A creature with this trait is a member of the formian ancestry. They are ant-like creatures from hive mind colonies who experience a “Call” to set out as individual beings. An ability with this trait can be used or selected only by formians."
  },
  {
    "key" : "fortune",
    "name" : "Fortune",
    "description" : "Un effet de fortune altère vos jets de dés à votre avantage. Vous ne pouvez pas bénéficier de plus d'un effet de fortune par jet de dés. Si plusieurs effets de fortune s'appliquent à un jet de dé, vous devez choisir lequel utiliser. Si un effet de fortune et un effet d'infortune s'appliquent à un même jet de dé, les deux s'annulent et vous lancez les dés normalement."
  },
  {
    "key" : "gunslinger",
    "name" : "Franc-tireur",
    "description" : "Cela indique les capacités de la classe de Franc-tireur."
  },
  {
    "key" : "cold",
    "name" : "Froid",
    "description" : "Les effets possédant ce trait infligent des dégâts de froid. Les créatures qui possèdent ce trait ont une connexion magique au froid."
  },
  {
    "key" : "fulu",
    "name" : "Fùlù",
    "description" : "Les fulus sont de petits charmes en papier qui peuvent être apposés sur une armure, un bouclier, une arme, une créature ou même une structure. Certains fulus sont composés de plusieurs de ces charmes et ne prennent effet qu'une fois que tous ont été apposés. Les fulus normaux ont des effets immédiats une fois apposés, tandis que les talismans fulu n'ont un effet qu'une fois activés. Une fois qu'un fulu a été activé, il produit ses effets pendant la durée indiqué avant de s'éteindre. Sauf indication contraire, les fulus expirent un an après leur création et redeviennent du papier ordinaire. Tous les fulus ont les traits fulu et consommable. Les fulus ont également un trait de tradition - arcanique, divine, occulte ou primordiale - déterminé par la tradition magique de son créateur. Par exemple, un fulu créé par un prêtre aura le trait divin, tandis qu'un sorcier qui s'intéresse au destin pourra créer un fulu avec le trait occulte. Certains fulus ont également le trait talisman, s'ils fonctionnent de la même manière que les talismans (par exemple en étant fixés à une armure, un bouclier ou une arme). Le bloc de statistique de chaque fulu indique le type d'objet ou de créature sur lequel il peut être apposé. Pour apposer ou retirer un fulu, il faut utiliser l'action Fixer un Fulu ou l'action Fixer un Talisman lorsque le fulu est aussi un talisman."
  },
  {
    "key" : "gfolian",
    "name" : "G'folian",
    "description" : "A creature with this trait is a member of the g'folian ancestry. They are fire-breathing intelligent beasts known for a deep appreciation of philosophy. An ability with this trait can be used or selected only by g'folians."
  },
  {
    "key" : "gadget",
    "name" : "Gadget",
    "description" : "Les gadgets sont des inventions technologiques consommables avec des usages innovants."
  },
  {
    "key" : "worngloves",
    "name" : "Gants portés",
    "description" : ""
  },
  {
    "key" : "ganzi",
    "name" : "Ganzi",
    "description" : "Un descendant planaire d'un être chaotique du Maelström, tel qu'un protéen."
  },
  {
    "key" : "gaptouched",
    "name" : "Gap-touched",
    "description" : "A creature with this trait is a member of the gap-touched versatile heritage. They are creatures with a strong connection to the Gap. An ability with this trait can be used or selected only by gap-touched."
  },
  {
    "key" : "guardian",
    "name" : "Gardien",
    "description" : ""
  },
  {
    "key" : "werecreature",
    "name" : "Garou",
    "description" : "Ces créatures métamorphes peuvent adopter des formes animales, humanoïdes et hybrides."
  },
  {
    "key" : "giant",
    "name" : "Géant",
    "description" : "Les géants sont des créatures humanoïdes massives."
  },
  {
    "key" : "hampering",
    "name" : "Gênant",
    "description" : "Après avoir touché avec l'arme, vous pouvez utiliser une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> pour infliger à la cible une pénalité de circonstances de -3 m à toutes les Vitesses. La pénalité se termine lorsque la cible a fait une action de déplacement, au début de votre prochain tour, si vous attaquez avec l'arme ou si vous vous éloignez hors d'allonge de la cible, selon ce qui se produit en premier."
  },
  {
    "key" : "general",
    "name" : "Général",
    "description" : "Un type de don qui peut être choisi par tous les personnages, peu importe leur ascendance et leur classe, tant qu'ils possèdent les prérequis. Vous pouvez sélectionner un don doté de ce trait quand votre classe vous confère un don général."
  },
  {
    "key" : "genie",
    "name" : "Génie",
    "description" : "Les familles diverses de génies tiennent des positions proéminentes sur les plans Élémentaires. Ils possèdent des capacités magiques puissantes."
  },
  {
    "key" : "ghoran",
    "name" : "Ghoran",
    "description" : "Une ascendance de plante intelligente à la durée de vie longue en se reconstituant à partir de graines."
  },
  {
    "key" : "ghul",
    "name" : "Ghul",
    "description" : "Mort-vivant avide et glouton formé à l'origine à partir d'un génie."
  },
  {
    "key" : "gigas",
    "name" : "Gigas",
    "description" : ""
  },
  {
    "key" : "girtablilu",
    "name" : "Girtablilu",
    "description" : "La partie supérieure du corps des girtablilus est celle d'un humanoïde tandis que la partie inférieure est celle d'un scorpion massif."
  },
  {
    "key" : "gnome",
    "name" : "Gnome",
    "description" : "Une créature avec ce trait est un membre de l'ascendance gnome. Les gnomes sont un petit peuple capables avec la magie qui recherchent de nouvelles expériences et possèdent généralement une vision nocturne. Une capacité avec ce trait peut être utilisée ou sélectionnée seulement par les gnomes. Une arme avec ce trait est créée et utilisée par les gnomes."
  },
  {
    "key" : "goblin",
    "name" : "Gobelin",
    "description" : "Une créature possédant ce trait est un petit gobelinoïde frénétique. Les gobelins ont tendance à avoir vision dans le noir. Une capacité dotée de ce trait ne peut être utilisée ou choisie que par les gobelins. Une arme avec ce trait est créée et utilisée par les gobelins."
  },
  {
    "key" : "bugbear",
    "name" : "Gobelours",
    "description" : "Une créature possédant ce trait est un gobelinoïde à fourrure et discret. Les gobelours ont tendance à disposer de vision dans le noir."
  },
  {
    "key" : "golem",
    "name" : "Golem",
    "description" : ""
  },
  {
    "key" : "goloma",
    "name" : "Goloma",
    "description" : "Ce sont des humanoïdes isolés qui portent des yeux innombrables."
  },
  {
    "key" : "ghoul",
    "name" : "Goule",
    "description" : "Les goules sont de viles créatures mortes-vivantes qui festoient avec de la chair."
  },
  {
    "key" : "hungerseed",
    "name" : "Graine affamée",
    "description" : ""
  },
  {
    "key" : "etchedontoashield",
    "name" : "Gravée sur un bouclier",
    "description" : ""
  },
  {
    "key" : "etchedontoaweapon",
    "name" : "Gravée sur une arme",
    "description" : ""
  },
  {
    "key" : "etchedontoameleeweapon",
    "name" : "Gravée sur une arme au corps-à-corps",
    "description" : ""
  },
  {
    "key" : "etchedontoameleeweaponmonk",
    "name" : "Gravée sur une arme au corps-à-corps avec le trait moine",
    "description" : ""
  },
  {
    "key" : "etchedontoabludgeoningweapon",
    "name" : "Gravée sur une arme contondante",
    "description" : ""
  },
  {
    "key" : "etchedontoapiercingorslashingmeleeweapon",
    "name" : "Gravée sur une arme de corps-à-corps Perforante/Tranchante",
    "description" : ""
  },
  {
    "key" : "etchedontoaslashingmeleeweapon",
    "name" : "Gravée sur une arme de corps-à-corps Tranchante",
    "description" : ""
  },
  {
    "key" : "etchedontoathrownweapon",
    "name" : "Gravée sur une arme de jet",
    "description" : ""
  },
  {
    "key" : "etchedontoapiercingorslashingweapon",
    "name" : "Gravée sur une arme Perforante/Tranchante",
    "description" : ""
  },
  {
    "key" : "etchedontoaweaponwounholyrune",
    "name" : "Gravée sur une arme qui n'est pas impie",
    "description" : ""
  },
  {
    "key" : "etchedontoaweaponwoholyrune",
    "name" : "Gravée sur une arme qui n'est pas sainte",
    "description" : ""
  },
  {
    "key" : "etchedontoaweaponwoanarchicrune",
    "name" : "Gravée sur une arme sans rune Anarchique",
    "description" : ""
  },
  {
    "key" : "etchedontoaweaponwoaxiomaticrune",
    "name" : "Gravée sur une arme sans rune Axiomatique",
    "description" : ""
  },
  {
    "key" : "etchedontoarmor",
    "name" : "Gravée sur une armure",
    "description" : ""
  },
  {
    "key" : "etchedontomedheavyarmor",
    "name" : "Gravée sur une armure Intermédiaire ou Lourde",
    "description" : ""
  },
  {
    "key" : "etchedontolightarmor",
    "name" : "Gravée sur une armure légère",
    "description" : ""
  },
  {
    "key" : "etchedontoheavyarmor",
    "name" : "Gravée sur une armure lourde",
    "description" : ""
  },
  {
    "key" : "etchedontometalarmor",
    "name" : "Gravée sur une armure métallique",
    "description" : ""
  },
  {
    "key" : "etchedontomediumheavymetalarmor",
    "name" : "Gravée sur une armure métallique intermédiaire ou lourde",
    "description" : ""
  },
  {
    "key" : "etchedontolightmednmarmor",
    "name" : "Gravée sur une armure non métallique l/I",
    "description" : ""
  },
  {
    "key" : "etchedontoaclandagger",
    "name" : "Gravée sur une dague de clan",
    "description" : ""
  },
  {
    "key" : "gravity",
    "name" : "Gravité",
    "description" : ""
  },
  {
    "key" : "subjectivegravity",
    "name" : "Gravité subjective",
    "description" : "Tous les corps massifs peuvent constituer des centres de gravité avec la même force, mais seulement si une créature non-dénuée d'intelligence le souhaite. Des objets, des objets non tenus, des créatures dépourvues d'intelligence considèrent que ce plan est pourvu d'une microgravité. Les créatures sur un plan avec une gravité subjective peuvent se déplacer normalement le long d'une surface solide en imaginant que « vers le bas » se situe près de leurs pieds. Indiquer cette direction vers le bas est une action libre qui a le trait concentration. Si elle est suspendue au milieu de l'air, une créature peut reproduire le vol en choisissant une direction « descendante » et en tombant dans cette direction, se déplaçant de sa Vitesse ou de sa vitesse de vol. Ce pseudo-vol utilise l'action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'RDXXE7wMrSPCLv5k', 'param__object__label': this.textContent})\">Voler</div>."
  },
  {
    "key" : "graft",
    "name" : "Greffe",
    "description" : "Un objet qui possède le trait greffe est un exemple de tissu vivant qui a été implanté dans un hôte. Il fait partie intégrante du corps du sujet et réduit de 1 le nombre d'objets que la créature peut investir par jour. Chaque greffon possède le trait investi pour indiquer cette limitation - un greffon est comme un objet investi que la créature hôte n'a pas d'autre choix que d'investir. Si une créature reçoit un nouveau greffon alors que sa limite d'objets investis a déjà été réduite à zéro, le corps de l'hôte rejette le greffon. Une fois implanté, un greffon ne peut pas subir de dégâts séparément.\n\nSi un greffon est détaché du corps hôte, il peut être rattaché par tout effet permettant de rattacher des membres ou des organes, comme le sort Régénération. Un greffeur peut retirer un greffon en utilisant le même processus que celui requis pour en implanter un, bien que cela ne rétablisse pas nécessairement les organes remplacés par le greffon au départ. Les greffons nécessitent généralement des conditions de stockage particulières, comme des cuves alchimiques, pour rester viables en dehors d'un hôte. Les greffons peuvent généralement être améliorés dans leurs versions supérieures par une chirurgie supplémentaire, un mutagène de développement ou d'autres procédures médicales du même ordre."
  },
  {
    "key" : "gremlin",
    "name" : "Gremlin",
    "description" : "Fées cruelles et malicieuses, les gremlins se sont acclimatés à la vie dans l'Univers."
  },
  {
    "key" : "grenade",
    "name" : "Grenade",
    "description" : "Les armes dotées de ce trait peuvent-être projetées en utilisant l'action Tir de zone comme si elles disposaient du trait zone (explosion)."
  },
  {
    "key" : "grimoire",
    "name" : "Grimoire",
    "description" : "Les livres de sort sont des outils utiles à tout utilisateur de magie pour écrire des incantations et des runes de pouvoir, mais alors que la plupart des livres de sorts ne sont rien de plus que de l'encre sur du parchemin, les grimoires ont absorbé la magie des sorts qu'ils contiennent - une magie que les lanceurs de sorts avertis peuvent utiliser pour augmenter leurs sorts."
  },
  {
    "key" : "grioth",
    "name" : "Grioth",
    "description" : "Un grioth est un extraterrestre ressemblant à une chauve-souris qui possède des pouvoirs occultes et peut exister dans le vide sombre de l'espace. Ils ont une vision dans le noir et l'écholocalisation."
  },
  {
    "key" : "hag",
    "name" : "Guenaude",
    "description" : "Ces lanceuses de sorts malveillantes forment des cercles."
  },
  {
    "key" : "healing",
    "name" : "Guérison",
    "description" : "Un effet de guérison soigne le corps d'une créature, généralement en lui permettant de regagner des points de vie, mais parfois en le soignant de maladies ou d'autres effets handicapants."
  },
  {
    "key" : "fighter",
    "name" : "Guerrier",
    "description" : "Ce trait caractérise les capacités liées à la classe de Guerrier."
  },
  {
    "key" : "tracking",
    "name" : "Guidage",
    "description" : "Cette arme a été conçue avec plusieurs systèmes intégrés de ciblage, de stabilisateurs et de guidage. Les jets d'attaque effectués avec cette arme bénéficient d'un bonus d'objet égal à la valeur indiquée. Les attaques de zone effectuées avec cette arme obtiennent un bonus d'objet égal à la valeur indiquée au DD de classe des jets de sauvegarde."
  },
  {
    "key" : "tracking1",
    "name" : "guidage +1",
    "description" : ""
  },
  {
    "key" : "tracking2",
    "name" : "guidage +2",
    "description" : ""
  },
  {
    "key" : "tracking3",
    "name" : "guidage +3",
    "description" : ""
  },
  {
    "key" : "worngarment",
    "name" : "Habit porté",
    "description" : ""
  },
  {
    "key" : "halfling",
    "name" : "Halfelin",
    "description" : "Une créature avec ce trait est un membre de l'ascendance halfeline. Ces petites gens sont des vagabonds amicaux réputés pour leur chance. Une capacité avec ce trait peut être utilisée ou sélectionnée seulement par les halfelins. Une arme avec ce trait est créée et utilisée par les halfelins."
  },
  {
    "key" : "haunt",
    "name" : "Hantise",
    "description" : "Un danger doté de ce trait est un écho spirituel, souvent de quelqu'un qui a connu une mort tragique. Apaiser une hantise nécessite souvent de terminer ce qu'elle a laissé d'inachevé. Une hantise qui n'a pas été convenablement apaisée revient toujours au bout d'un certain temps."
  },
  {
    "key" : "hantu",
    "name" : "Hantu",
    "description" : ""
  },
  {
    "key" : "herald",
    "name" : "Héraut divin",
    "description" : "Presque toutes les divinités ont un représentant spécifique connu sous le nom de héraut. Les hérauts sont aussi divers dans leurs apparences et leurs capacités que les dieux eux-mêmes. Une créature avec le type héraut est toujours unique."
  },
  {
    "key" : "heritage",
    "name" : "Héritage",
    "description" : ""
  },
  {
    "key" : "hobgoblin",
    "name" : "Hobgobelin",
    "description" : "Une créature possédant ce trait est un grand gobelinoïde militariste. Les hobgobelins ont tendance à disposer de vision dans le noir."
  },
  {
    "key" : "lizardfolk",
    "name" : "Homme-lézard",
    "description" : "Les hommes-lézards sont une famille d’humanoïdes reptiliens. Ces humanoïdes reptiliens, aussi appelés iruxis, sont extrêmement adaptables et patients."
  },
  {
    "key" : "merfolk",
    "name" : "Homme-poisson",
    "description" : "Le haut du corps de ces humanoïdes aquatiques est celui d'un humain alors que la partie inférieure est semblable à un poisson."
  },
  {
    "key" : "ratfolk",
    "name" : "Homme-rat",
    "description" : "Une créature dotée de ce trait est un membre de l'ascendance des hommes-rats. Les hommes-rats sont des humanoïdes qui ressemblent à des rats."
  },
  {
    "key" : "serpentfolk",
    "name" : "Homme-serpent",
    "description" : "Les hommes-serpents sont une famille d'humanoïdes serpents."
  },
  {
    "key" : "duergar",
    "name" : "Hryngar",
    "description" : ""
  },
  {
    "key" : "hryngar",
    "name" : "Hryngar",
    "description" : "Peuple de nains souterrains, les hryngars possèdent généralement la vision dans le noir, une résistance au poison et une répulsion à l'égard de la lumière vive."
  },
  {
    "key" : "oil",
    "name" : "Huile",
    "description" : "Les huiles sont des gels, des onguents, des pâtes ou des baumes magiques que l'on applique sur un objet et qui sont consommés lors du processus."
  },
  {
    "key" : "human",
    "name" : "Humain",
    "description" : "Une créature dotée de ce trait appartient à l'ascendance des humains. Les humains se présentent sous la forme d'une multitude de peuples et sont réputés pour leurs capacités d'adaptation. Un pouvoir doté de ce trait peut seulement être choisi ou utilisé par des humains."
  },
  {
    "key" : "humanoid",
    "name" : "Humanoïde",
    "description" : "Les créatures humanoïdes raisonnent et agissent de manière comparable aux humains. Elles se tiennent généralement debout et possèdent deux bras et deux jambes."
  },
  {
    "key" : "aquadynamic",
    "name" : "Hydrodynamique",
    "description" : "Cette armure est conçue pour une utilisation sous l'eau, avec une conception rationnalisée et des matériaux de flottaison utilisés à des endroits stratégiques. Vous n'appliquez pas la pénalité d'armure aux test d'Acrobaties ou d'Athlétisme dans l'eau ou les liquides similaires."
  },
  {
    "key" : "ifrit",
    "name" : "Ifrit",
    "description" : "Un type de descendant de génie issu d'un être du plan du Feu."
  },
  {
    "key" : "ijtikri",
    "name" : "Ijtikri",
    "description" : "A creature with this trait is a member of the ijtikri ancestry. They are air-breathing squid-like aberrations with an oblong hardened head and numerous tentacular arms. An ability with this trait can be used or selected only by ijtikris."
  },
  {
    "key" : "ikeshti",
    "name" : "Ikeshti",
    "description" : ""
  },
  {
    "key" : "ikon",
    "name" : "Ikône",
    "description" : "Un objet avec le trait ikône est un objet spécial fourni ou créé par la divinité d'un exalté qui est si attachée à cet exalté qu'il peut servir de conduit sacré à son pouvoir. Vous obtenez trois ikônes au niveau 1. Chaque ikône possède une capacité d'immanence passive et une capacité de transcendance activée. Un don avec le trait ikône imprègne l'une de vos ikônes avec des capacités supplémentaires. À chaque fois que vous obtenez un don avec le trait ikône, choisissez celle de vos ikônes qui acquiert cette capacité. Si vous disposez de plusieurs ikônes qui remplissent les conditions permettant d'utiliser le don, vous pouvez prendre le don plusieurs fois pour appliquer ses effets à une autre de vos ikônes. Ces dons énumèrent dans quelles ikônes, ils peuvent être imprégnées et combien d'entre eux peuvent être imprégnés dans une seule ikône."
  },
  {
    "key" : "illusion",
    "name" : "Illusion",
    "description" : "Les effets et les objets magiques avec ce trait impliquent de faux stimulus sensoriels."
  },
  {
    "key" : "unholy",
    "name" : "Impie",
    "description" : "Les effets avec le trait impie sont liés à de puissantes forces magiques de cruauté et du péché. Ils ont souvent des effets plus forts sur les créatures saintes. Les créatures avec ce trait sont fortement dévoués à des causes impies et ont souvent une faiblesse contre ce qui est saint. Si une créature ayant une faiblesse contre ce qui est impie utilise un objet ou un effet impie, elle subit des dégâts de sa faiblesse."
  },
  {
    "key" : "implanted",
    "name" : "Implanté",
    "description" : ""
  },
  {
    "key" : "infused",
    "name" : "Imprégné",
    "description" : "Un objet alchimique avec le trait imprégné possède une durée de vie limitée. Cet objet a une durée de vie limitée au bout de laquelle il devient inerte. Tous les effets non permanents de vos objets alchimiques imprégnés, à l'exception des afflictions telles que les poisons à action lente, prennent fin lorsque vous faites de nouveau vos préparatifs quotidiens."
  },
  {
    "key" : "reckless",
    "name" : "Imprudent",
    "description" : "Les actions avec le trait imprudent font courir le risque au pilote de perdre le contrôle d'un véhicule. Lorsqu'il effectue une action imprudente, le pilote doit d'abord tenter un test de pilotage approprié pour garder le contrôle du véhicule."
  },
  {
    "key" : "impulse",
    "name" : "Impulsion",
    "description" : "Les actions magiques primaires que les kinétistes utilisent sont appelées des impulsions. Vous pouvez utilisez une impulsion seulement si votre aura kinétique est active et qu'elle canalise cet élément et que vous disposez d'une main libre pour façonner le flux élémentaire. Le trait impulsion signifie que l'action possède le trait concentration à moins qu'une autre capacité ne change ceci. Si une impulsion vous permet de choisir un élément, vous pouvez choisir tout élément que vous êtes en train de canaliser et l'impulsion obtiendra le trait de cet élément."
  },
  {
    "key" : "caster",
    "name" : "Incantateur",
    "description" : "Cette arme peut-être modifiée en Lançant un sort (y-compris un tour de magie) utilisant au moins 2 actions. Lorsque vous le faites, résolvez le sort normalement. Une fois le sort lancé, s'il possédait le trait acide, froid, feu, électricité, son, esprit, vitalité ou vide, l'arme inflige des dégâts de ce type au lieu de ses dégâts habituels jusque la fin de votre prochain tour. Si l'arme possède le trait aéon et qu'une gemme de sort y est installée, cela dure 1 minute. Si le sort inflige plus d'un type de dégâts, choisissez en un au moment ou vous tirez avec l'arme."
  },
  {
    "key" : "incarnate",
    "name" : "Incarnation",
    "description" : "Un sort avec le trait incarné est similaire aux sorts qui invoquent des créatures, mais il ne conjure pas un sbire avec le trait convoqué. Au lieu de cela, lorsqu'elle est invoquée, la créature incarnée effectue l'action précisée dans Arrivée lorsque vous finissez de lancer le sort. À la fin de votre prochain tour, la créature incarnée peut soit <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'UHpkTuCtyaPqiCAB', 'param__object__label': this.textContent})\">Faire un pas</div>, soit <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'Bcxarzksqt9ezrs6', 'param__object__label': this.textContent})\">Marcher rapidement</div>, soit utiliser l'action correspondant à un autre type de déplacement qu'elle possède (comme Grimper ou <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'H6v1VgowHaKHnVlG', 'param__object__label': this.textContent})\">Creuser</div>) puis elle utilise son action Départ. Le sort prend alors fin. Les noms des actions spécifiques Arrivée et Départ sont indiqués après le mot \"Arrivée\" ou \"Départ\" respectivement, ainsi que leurs traits éventuels. Une créature invoquée par un sort d'incarnation agit dans votre intérêt, dirige ses effets loin de vous et de vos alliés autant que possible et peut écouter vos demandes mais prend finalement ses propres décisions. Si le sort indique que l'incarnation prend une décision, le MJ détermine ce que l'incarnation ferait. Il se peut même qu'il devienne plus enclin à faire exactement ce que vous souhaitez au fil des conjurations. L'incarnation n'est pas une créature à part entière. Elle ne peut pas utiliser d'autres actions, ni être ciblée ou blessée par des coups, des sorts ou d'autres effets, à moins qu'ils ne puissent cibler ou mettre fin à un effet de sort (comme _Dissipation de la magie_). L'incarnation possède une taille afin de déterminer son placement pour les effets, mais elle ne bloque pas le déplacement. Le cas échéant, ses effets utilisent votre DD de sort et votre modificateur de jet d'attaque de sort."
  },
  {
    "key" : "inevitable",
    "name" : "Inévitable",
    "description" : "Ces éons créatures artificielles ont été créés par les axiomites. Chaque type d'inévitable est dédié à une tâche spécifique. La plupart des inévitables ont une faiblesse contre les dégâts chaotiques."
  },
  {
    "key" : "misfortune",
    "name" : "Infortune",
    "description" : "Un effet d'infortune altère vos jets de dés à votre détriment. Vous ne pouvez pas subir plus d'un effet d'infortune par jet de dés. Si plusieurs effets d'infortune s'appliquent, le MJ décide lequel est le pire et l'applique. Si un effet de fortune et un effet d'infortune s'appliquent à un même jet de dé, les deux s'annulent et vous lancez les dés normalement."
  },
  {
    "key" : "ingested",
    "name" : "Ingéré",
    "description" : "Un poison ingéré est activé en l'appliquant à la nourriture ou à la boisson qui sera consommée par une créature vivante ou en le plaçant directement dans la bouche d'une créature vivante. Une créature tente un jet de sauvegarde contre un tel poison lorsqu'elle consomme le poison ou la nourriture ou la boisson contenant le poison. Le délai des poisons ingérés varie généralement de 1 minute à 1 jour."
  },
  {
    "key" : "inhaled",
    "name" : "Inhalé",
    "description" : "Un poison inhalé est activé en le libérant de son contenant. Une fois relâché, le poison crée un nuage qui remplit un cube de 3 m de côte qui dure pendant 1 minute ou jusqu'à ce qu'un vent fort dissipe le nuage. Toute créature qui pénètre dans ce nuage est exposée au poison et doit tenter un jet de sauvegarde contre lui. Une créature consciente du poison avant de pénétrer dans le nuage peut utiliser une action unique pour retenir son souffle et obtenir un bonus de circonstances de +2 au jet de sauvegarde pendant 1 round."
  },
  {
    "key" : "injection",
    "name" : "Injection",
    "description" : "Cette arme peut être remplie d'un poison de blessure. Immédiatement après une attaque réussie avec l'arme, vous pouvez injecter à la cible le poison chargé avec une seule action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div>. Remplir l'arme avec une nouvelle substance nécessite 3 actions <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> et utilise les deux mains."
  },
  {
    "key" : "inscribed",
    "name" : "Inscriptible",
    "description" : "L'armure ou le bouclier a été traité de façon à ce qu'on puisse y inscrire des symboles magiques en utilisant la même méthode que pour la fabrication d'un parchemin. La partie permettant d'y écrire peut contenir un parchemin inscrit. Vous avez besoin d'une main libre pour activer le parchemin, mais vous n'avez pas besoin d'<div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> pour le tirer. Vous pouvez également Activer la magie pour effacer le parchemin que l'armure contient actuellement. On ne peut pas inscrire un nouveau parchemin sur l'armure si un parchemin y est déjà inscrit ou si l'armure est brisée."
  },
  {
    "key" : "unstable",
    "name" : "Instable",
    "description" : "Les actions instables dépendent de fonctions expérimentales de votre innovation que même vous ne pouvez pas pleinement prédire. Après avoir utilisé une action instable sur une innovation, en utiliser une autre devient dangereux."
  },
  {
    "key" : "installed",
    "name" : "Installé",
    "description" : "Certains boucliers ne sont pas tenus, mais intégrés en tant qu’améliorations d’armure ou d’arme. Vous pouvez <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'xjGwis0uaC2305pm', 'param__object__label': this.textContent})\">Lever un bouclier</div> installé en tant qu’amélioration d’armure comme à l'ordinaire. Les boucliers ne peuvent être installés que dans des armes possédant le trait parade. Lorsque vous utilisez une arme permettant une parade avec une amélioration de bouclier pour obtenir un bonus à votre CA, l’amélioration de bouclier émet une barrière inertielle amortisseuse et vous <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'xjGwis0uaC2305pm', 'param__object__label': this.textContent})\">Levez le bouclier</div> automatiquement. Si vous utilisez l’arme à d’autres fins, le bouclier n’est plus levé et vous ne bénéficiez plus du bonus à votre CA. Vous ne pouvez pas <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'xjGwis0uaC2305pm', 'param__object__label': this.textContent})\">Lever un bouclier</div> installé en tant qu’amélioration d’une quelconque autre manière."
  },
  {
    "key" : "installedinonehandedweapongrip",
    "name" : "Installé dans la crosse d'une arme à une main",
    "description" : ""
  },
  {
    "key" : "installedinaweaponsight",
    "name" : "Installé dans le viseur d'une arme",
    "description" : ""
  },
  {
    "key" : "installedinadatapad",
    "name" : "Installé dans un datapad",
    "description" : ""
  },
  {
    "key" : "installedinagrenadelauncherortwohandedweaponwithanundermoundedgrenadelauncher",
    "name" : "Installé dans un lance-grenades ou une arme à deux mains avec un lance-grenades intégré",
    "description" : ""
  },
  {
    "key" : "installedinaweapon",
    "name" : "Installé dans une arme",
    "description" : ""
  },
  {
    "key" : "installedintwohandedweapon",
    "name" : "Installé dans une arme à deux mains",
    "description" : ""
  },
  {
    "key" : "installedinaweaponwiththekickbacktrait",
    "name" : "Installé dans une arme avec le trait recul",
    "description" : ""
  },
  {
    "key" : "installedinarmor",
    "name" : "Installé dans une armure",
    "description" : ""
  },
  {
    "key" : "installedinarmorwiththeenergyshieldingupgrade",
    "name" : "Installé dans une armure avec l'amélioration écran énergétique",
    "description" : ""
  },
  {
    "key" : "installedinarmorwiththeexposedtrait",
    "name" : "Installé dans une armure avec le trait exposé",
    "description" : ""
  },
  {
    "key" : "installedinrangedweaponwithoutaloudener",
    "name" : "Installé sur une arme à distance sans silencieux",
    "description" : ""
  },
  {
    "key" : "installedonaweaponwithoutasilencer",
    "name" : "Installé sur une arme sans silencieux",
    "description" : ""
  },
  {
    "key" : "incorporeal",
    "name" : "Intangible",
    "description" : "Une créature ou un objet intangible ne possède pas de forme physique. Elle peut passer au travers des objets solides, y compris les murs. Lorsqu'elle se trouve à l'intérieur d'un objet, une créature intangible ne peut percevoir, attaquer ou interagir avec rien en dehors de l'objet et si elle débute son tour dans un objet, elle est Ralentie 1 jusqu'à la fin de son tour. Une créature intangible peut passer à travers une créature tangible et vice-versa mais ne peut terminer son déplacement dans l'espace que l'autre occupe. Une créature intangible ne peut pas tenter de tests basés sur la Force contre les créatures ou les objets tangibles — seulement contre les créatures ou objets intangibles — à moins que ces objets ne possèdent la rune de propriété spectrale. De la même manière, une créature tangible ne peut tenter de tests basés sur la Force contre les créatures ou objets intangibles. Les créatures intangibles possèdent habituellement une immunité contre les effets ou les états qui nécessitent de posséder un corps physique, comme la maladie, le poison et les dégâts de précision. Elles possèdent habituellement une résistance contre tous les dégâts (à l'exception des dégâts de force, les dégâts spirituels et les dégats des <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappes</div> infligées avec la rune de propriété spectrale) avec une résistance doublée contre les dégâts non magiques."
  },
  {
    "key" : "integrated1d6b",
    "name" : "Integré 1d6 C",
    "description" : ""
  },
  {
    "key" : "integrated1d6p",
    "name" : "Intégré 1d6 P",
    "description" : ""
  },
  {
    "key" : "integrated1d6s",
    "name" : "Intégré 1d6 T",
    "description" : ""
  },
  {
    "key" : "integrated1d6sversatilep",
    "name" : "Intégré 1d6 T (Polyvalent P)",
    "description" : ""
  },
  {
    "key" : "intelligent",
    "name" : "Intelligent",
    "description" : "Un objet doté de cette caractéristique est intelligent et possède son libre arbitre et sa propre personnalité, ainsi que plusieurs statistiques que la plupart des objets ne possèdent pas. Les objets intelligents ne peuvent pas être fabriqués par des moyens normaux, et ils sont toujours rares ou uniques."
  },
  {
    "key" : "interact",
    "name" : "Interagir",
    "description" : ""
  },
  {
    "key" : "downtime",
    "name" : "Intermède",
    "description" : "Une activité dotée de ce trait dure au moins une journée et peut seulement être entreprise lors d'un intermède."
  },
  {
    "key" : "inventor",
    "name" : "Inventeur",
    "description" : "Cela indique les capacités de la classe d'inventeur."
  },
  {
    "key" : "invested",
    "name" : "Investi",
    "description" : "Un personnage ne peut investir que 10 objets magiques qui ont le trait investi. Aucun des effets magiques de l'objet ne s'applique si le personnage ne l'a pas investi, il ne peut être activé, bien que le personnage obtienne tout de même des avantages normaux liés au maniement de l'objet physique (un chapeau protège la tête de la pluie)."
  },
  {
    "key" : "izalguun",
    "name" : "Izalguun",
    "description" : "A creature with this trait is a member of the izalguun ancestry. They are large, six-limbed isolationist humanoids capable of adopting a bipedal or quadrupedal stance. An ability with this trait can be used or selected only by izalguuns."
  },
  {
    "key" : "thrown",
    "name" : "Jet",
    "description" : "Vous pouvez lancer cette arme pour faire une attaque à distance. Une arme de jet ajoute votre modificateur de Force aux dégâts comme le fait une arme de corps-à-corps. Lorsque ce trait apparaît sur une arme de corps-à-corps, il inclut également le facteur de portée."
  },
  {
    "key" : "thrown10",
    "name" : "Jet 10 ft (3m)",
    "description" : ""
  },
  {
    "key" : "thrown100",
    "name" : "Jet 100 ft (30m)",
    "description" : ""
  },
  {
    "key" : "thrown15",
    "name" : "Jet 15 ft (4,5m)",
    "description" : ""
  },
  {
    "key" : "thrown20",
    "name" : "Jet 20 ft (6m)",
    "description" : ""
  },
  {
    "key" : "thrown200",
    "name" : "Jet 200 ft (60m)",
    "description" : ""
  },
  {
    "key" : "thrown30",
    "name" : "Jet 30 ft (9m)",
    "description" : ""
  },
  {
    "key" : "thrown40",
    "name" : "Jet 40 ft (12m)",
    "description" : ""
  },
  {
    "key" : "thrown50",
    "name" : "jet 50 ft (15m)",
    "description" : ""
  },
  {
    "key" : "thrown60",
    "name" : "Jet 60 ft (18m)",
    "description" : ""
  },
  {
    "key" : "thrown80",
    "name" : "Jet 80 ft (24m)",
    "description" : ""
  },
  {
    "key" : "jinsul",
    "name" : "Jinsul",
    "description" : ""
  },
  {
    "key" : "jotunborn",
    "name" : "Jotunborn",
    "description" : ""
  },
  {
    "key" : "jousting",
    "name" : "Joute",
    "description" : "l'arme est adaptée au combat monté, avec un harnais ou un moyen similaire. Lorsque vous êtes sur une monture, si vous vous êtes déplacé d'au moins 3 m lors de l'action précédant votre attaque, vous ajoutez un bonus de circonstances aux dégâts à cette attaque égal au nombre de dés de dégâts de l'arme. En outre, lorsque vous êtes sur une monture, vous pouvez manier l'arme d'une seule main, ce qui permet de changer le dé de dégâts pour la valeur indiquée."
  },
  {
    "key" : "joustingd10",
    "name" : "Joute d10",
    "description" : ""
  },
  {
    "key" : "joustingd4",
    "name" : "Joute d4",
    "description" : ""
  },
  {
    "key" : "joustingd6",
    "name" : "Joute d6",
    "description" : ""
  },
  {
    "key" : "joustingd8",
    "name" : "Joute d8",
    "description" : ""
  },
  {
    "key" : "twin",
    "name" : "Jumelle",
    "description" : "Ces armes sont utilisées par paire et se complètent. Lorsque vous attaquez avec une arme jumelle, vous ajoutez un bonus de circonstances au jet de dégâts égal au nombre de dés de dégâts de votre arme si vous avez déjà attaqué avec une arme différente du même type ce tour-ci. Les armes doivent être du même type pour bénéficier de ce trait, mais elles n'ont pas besoin d'avoir les mêmes runes."
  },
  {
    "key" : "vigilante",
    "name" : "Justicier",
    "description" : "Vos dons de classe et vos dons de justicier sont associés à votre identité de justicier et les utiliser sous votre identité sociale risque de conduire à permettre de vous démasquer en tant que justicier. Si votre identité est exposée au public, vous perdez les bénéfices du dévouement de justicier pour vous déguiser, mais vous pouvez passer 1 semaine d'intermède pour créer une nouvelle identité sociale."
  },
  {
    "key" : "kaiju",
    "name" : "Kaiju",
    "description" : ""
  },
  {
    "key" : "kalo",
    "name" : "Kalo",
    "description" : ""
  },
  {
    "key" : "kami",
    "name" : "Kami",
    "description" : "Les kami sont des esprits de l'Univers qui se lient à un objet ou un lieu spécifique."
  },
  {
    "key" : "kasatha",
    "name" : "Kasatha",
    "description" : ""
  },
  {
    "key" : "kashrishi",
    "name" : "Kashrishi",
    "description" : "Une ascendance robuste portant des cornes de cristal distinctives avec des capacités psychiques innées."
  },
  {
    "key" : "khizar",
    "name" : "Khizar",
    "description" : ""
  },
  {
    "key" : "gnoll",
    "name" : "Kholo",
    "description" : "Kholos are humanoids that resemble hyenas."
  },
  {
    "key" : "kineticist",
    "name" : "Kinétiste",
    "description" : "Ceci indique les capacités de la classe de kinétiste."
  },
  {
    "key" : "kitsune",
    "name" : "Kitsune",
    "description" : "Ce sont des humanoïdes changeurs de forme dont la forme véritable ressemble à celle d'un renard."
  },
  {
    "key" : "kobold",
    "name" : "Kobold",
    "description" : "Une créature possédant ce trait fait partie de l'ascendance kobolde. Les kobolds sont des humanoïdes reptiliens qui sont généralement de petite taille et possèdent vision dans le noir."
  },
  {
    "key" : "kothama",
    "name" : "Kothama",
    "description" : ""
  },
  {
    "key" : "kovintus",
    "name" : "Kovintus",
    "description" : "Humanoïdes reclus avec un talent inné pour la géomancie, les kovintus ont un lien intrinsèque avec la nature et la magie"
  },
  {
    "key" : "kucharn",
    "name" : "Kucharn",
    "description" : ""
  },
  {
    "key" : "laminar",
    "name" : "Laminaire",
    "description" : "L'armure est composée de sections superposées, de sorte que la briser ne pose pas un grand problème. La pénalité de statut à la CA si cette armure est brisée est de -1 pour une armure intermédiaire brisée, de -2 pour une armure lourde brisée et il n'y en a aucune lorsqu'il s'agit d'une armure légère brisée."
  },
  {
    "key" : "spellgun",
    "name" : "Lancesort",
    "description" : "Le trait lancesort apparaît sur les objets qui peuvent générer un effet magique qui s'envole comme une balle. Vous pouvez effectuer un jet d'attaque de sort avec un lancesort ou un jet d'attaque à distance en utilisant votre maîtrise avec les armes à feu simples. Les lancesorts ont un facteur de portée qui s'applique quel que soit le type de jet d'attaque que vous faites. Bien que vous puissiez utiliser votre maîtrise pour les armes à feu simples, un Lancesort n'est pas réellement une arme à feu. Vous ne bénéficiez pas des dégâts d'une <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> d'arme à feu, ni d'autres avantages comme l'effet critique spécialisé. De même, vous ne pouvez pas charger ou recharger un Lancesort, y apposer des talismans, faire une frappe de lancesort dans le cadre d'une action qui vous permet de faire une <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> d'arme à feu et ainsi de suite."
  },
  {
    "key" : "launching",
    "name" : "Lanceur",
    "description" : "Un mécanisme à l'intérieur de ce bouclier permet de tirer des projectiles, ce qui fait que le bouclier fonctionne également comme une arme à distance. Le trait indique le type d'arme, par exemple : \"lanceur de fléchettes\". <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frapper</div> avec le lanceur nécessite le même nombre de mains que d'habitude, sauf que la main qui tient le bouclier compte dans ce total, de sorte qu'une arme à distance à une main ne nécessiterait qu'une seule main. Le rechargement prend le nombre normal d'actions <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div>, avec un minimum de 1 action et vous ne pouvez pas utiliser la main qui tient votre bouclier pour le recharger."
  },
  {
    "key" : "lashunta",
    "name" : "Lashunta",
    "description" : ""
  },
  {
    "key" : "leshy",
    "name" : "Léchi",
    "description" : "Une créature dotée de ce trait est membre de l'ascendance léchie. Ces petites créatures végétales ou champignons prennent une forme humanoïde."
  },
  {
    "key" : "cursebound",
    "name" : "Lié à une malédiction",
    "description" : "Abilities with this trait tighten your oracular curse's grasp on your soul in exchange for divine insights, giving you the cursebound condition (see below). When you use a cursebound ability, you become cursebound 1, or if you were already cursebound, you increase the value of your cursebound condition by 1. As cursebound abilities are directly linked to your oracular curse, you can't use a cursebound ability if you don't have an oracular curse or if you are already at your maximum cursebound value. You can't mitigate or bypass the drawbacks of any cursebound ability with spells or other effects, and the effects of any cursebound ability end when you Refocus and remove the cursebound condition. A cursebound ability that allows a defense uses your spell attack modifier or spell DC unless noted otherwise."
  },
  {
    "key" : "lineage",
    "name" : "Lignée",
    "description" : "Un don avec ce trait indique que le personnage descend d'un type particulier de créature. Vous ne pouvez avoir qu'un don de lignée. Vous ne pouvez sélectionner de don de lignée qu'au niveau1 et vous ne pouvez pas utiliser le réapprentissage pour en gagner un ou en perdre un."
  },
  {
    "key" : "lilu",
    "name" : "Lilu",
    "description" : ""
  },
  {
    "key" : "linguistic",
    "name" : "Linguistique",
    "description" : "Un effet doté de ce trait repose sur la compréhension d'une langue. Un effet linguistique qui cible une créature fonctionne seulement si la cible comprend la langue que vous parlez."
  },
  {
    "key" : "litany",
    "name" : "Litanie",
    "description" : "Les litanies sont des sorts de dévotion spéciaux, typiquement utilisés par les champions, qui coûtent une action unique et qui confèrent généralement une immunité temporaire aux autres litanies."
  },
  {
    "key" : "light",
    "name" : "Lumière",
    "description" : "Les effets de lumière prennent le pas sur les ténèbres non magiques qui couvrent une zone et peuvent contrer les ténèbres magiques. Vous devez généralement cibler directement de la magie de ténèbres avec votre magie de lumière afin de la contrer, mais certains sorts tentent automatiquement de contrer ces ténèbres."
  },
  {
    "key" : "worneyeglasses",
    "name" : "Lunettes portées",
    "description" : ""
  },
  {
    "key" : "corpsefolk",
    "name" : "Macchabée",
    "description" : "A creature with this trait has the corpsefolk versatile heritage. An ability with this trait can be used or selected only by corpsefolk."
  },
  {
    "key" : "madrosarai",
    "name" : "Madrosaraï",
    "description" : "A creature with this trait is a member of the madrosarai ancestry. They are humanoids known for calm temperaments, vibrant coloration, and a strong connection with magic. An ability with this trait can be used or selected only by madrosarais."
  },
  {
    "key" : "maftet",
    "name" : "Maftet",
    "description" : "La partie supérieure du corps d'un maftet est celle d'un humanoïde, son corps étant celui d'un lion avec des ailes de faucon."
  },
  {
    "key" : "wizard",
    "name" : "Magicien",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe de magicien."
  },
  {
    "key" : "magic",
    "name" : "Magie",
    "description" : ""
  },
  {
    "key" : "pervasivemagic",
    "name" : "Magie envahissante",
    "description" : ""
  },
  {
    "key" : "magical",
    "name" : "Magique",
    "description" : "Quelque chose dotée du trait magique est imprégnée d'énergies magiques qui ne sont pas liées à une tradition magique spécifique. Certains objets ou effets sont liés de près à une tradition magique particulière imprégnée. Dans ces cas, l'objet possède le trait arcanique, divin, occulte ou primordial au lieu d'avoir le trait magique. N'importe lequel de ces traits induit que l'objet est aussi magique."
  },
  {
    "key" : "magitech",
    "name" : "Magitech",
    "description" : "Le augmentations magitech sont une combinaison de composants cybernétiques et magiques, contenant des éléments tels que des cristaux chargés mystiquement, des alliages de métal céleste et des microchips gravés de runes. Les augmentatations magitech sont magiques mais elles ne peuvent être dissipées à moins que l'effet ou l'attaque ne spécifie qu'elle affecte les augmentations."
  },
  {
    "key" : "magus",
    "name" : "Magus",
    "description" : "Cela indique les capacités de la classe de magus."
  },
  {
    "key" : "freehand",
    "name" : "Main-libre",
    "description" : "Cette arme n'occupe pas votre main, généralement parce qu'elle est intégrée à votre armure. Une arme main-libre ne peut pas être Désarmée. Vous pouvez utiliser la main couverte par votre arme main-libre pour brandir d'autres objets, effectuer des actions de manipulation, etc. Vous ne pouvez pas attaquer avec une arme main-libre si vous brandissez quoi que ce soit dans cette main ou utilisez autrement cette main. Lorsque vous ne maniez aucun objet et que vous n'utilisez pas autrement la main, vous pouvez utiliser des capacités qui exigent que vous ayez une main libre ainsi que celles qui nécessitent que vous portiez une arme dans cette main. Chacune de vos mains ne peut avoir qu'une seule arme main-libre."
  },
  {
    "key" : "unarmed",
    "name" : "Mains nues",
    "description" : "Une attaque à mains nues utilise votre corps à la place d'une arme fabriquée. Une attaque à mains nues n'est pas considérée comme une arme, bien qu'elle soit classée avec les armes dans le cadre des groupes d'armes et qu'elle puisse avoir des traits d'armes. Comme elle vient d'une partie de votre corps, une attaque à mains nues ne peut pas être Désarmée. Elle n'occupe pas non plus la main, même si un poing ou autre appendice de préhension suit les mêmes règles qu'une arme ayant le trait main-libre."
  },
  {
    "key" : "disease",
    "name" : "Maladie",
    "description" : "Un effet doté de ce trait est capable de transmettre une ou plusieurs maladies. Une maladie est généralement une affliction."
  },
  {
    "key" : "unwieldy",
    "name" : "Malcommode",
    "description" : "Les armes avec ce trait sont impsantes et malcommodes et on ne peut tirer sans d'abord les refroidir ou sont par ailleurs difficiles à utiliser avec des attaques répétées. Vous ne pouvez pas utiliser plus d'une fois par round une arme malcommode et ne pouvez pas l'utiliser pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frapper</div> dans le cadre d'une réaction, telle que <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'KAVf7AmRnbCAHrkT', 'param__object__label': this.textContent})\">Frappe réactive</div>."
  },
  {
    "key" : "curse",
    "name" : "Malédiction",
    "description" : "Une malédiction est un effet qui inflige une affliction de longue durée à une créature. Les malédictions sont toujours magiques. Elles sont généralement causées par un sort ou un piège. Les effets avec ce trait peuvent être retirés seulement par des effets qui ciblent spécifiquement les malédictions."
  },
  {
    "key" : "hex",
    "name" : "Maléfice",
    "description" : "Un maléfice est un sort provoqué par l'attention et l'intervention directe de votre patron. Votre patron ne prend pas très bien de devoir être dérangé à plusieurs reprises, de sorte que vous ne pouvez lancer qu'un seul sort qui a le trait maléfice à chaque tour. Les tentatives d'en utiliser un second échouent automatiquement et provoquent généralement chez votre familier un feulement de déplaisir lorsque votre patron rejette votre appel."
  },
  {
    "key" : "manifestation",
    "name" : "Manifestation",
    "description" : "Les dons avec ce trait améliorent ou altèrent vos manifestations solaires (orbe, aura et arme) ou vous permettent de créer un nouveau type de manifestation solaire."
  },
  {
    "key" : "manipulate",
    "name" : "Manipulation",
    "description" : "Afin de pouvoir entreprendre une action dotée de ce trait, vous devez manipuler physiquement un objet ou faire certains gestes. Les créatures qui ne possèdent pas de membre adapté ne peuvent pas entreprendre les actions dotées de ce trait. Les actions de manipulation déclenchent souvent des réactions."
  },
  {
    "key" : "maraquoi",
    "name" : "Maraquoi",
    "description" : "A creature with this trait is a member of the maraquoi ancestry. They are tailed simian humanoids with seven reproductive sexes who cherish family, deeply mourn the dead, and detect sound through their skin. An ability with this trait can be used or selected only by maraquois."
  },
  {
    "key" : "wornmask",
    "name" : "Masque porté",
    "description" : ""
  },
  {
    "key" : "cursed",
    "name" : "Maudit",
    "description" : "Un objet doté de ce trait est maudit pour causer des ennuis à son propriétaire. Une malédiction n'est pas détectée lorsque l'objet est identifié, mais un succès critique révèle à la fois la présence et la nature exacte de la malédiction. Les objets maudits ne peuvent pas être jetés une fois qu'ils ont été déclenchés ou investis pour la première fois. L'objet ne peut être retiré que si la malédiction est levée."
  },
  {
    "key" : "clockwork",
    "name" : "Mécanique",
    "description" : "Les créatures mécaniques sont des créatures artificielles complexes et délicates qui peuvent être programmées pour accomplir des tâches spécifiques."
  },
  {
    "key" : "mechanical",
    "name" : "Mécanisme",
    "description" : "Un danger doté de ce trait est un objet physique artificiel."
  },
  {
    "key" : "mental",
    "name" : "Mental",
    "description" : "Un effet mental peut influencer l'esprit de sa cible. Il n'aura aucun effet sur un objet ou une créature dénuée d'intelligence."
  },
  {
    "key" : "mindshift",
    "name" : "Mentalisation",
    "description" : "Une action dotée de ce trait peut toujours être modifiée pour utiliser la puissance brute de votre esprit. Lorsque vous entreprenez cette action, vous pouvez choisir de remplacer les dégâts qu'elle inflige par des dégâts mentaux, lui donner le trait mental et remplacer tout jet de sauvegarde qu'elle nécessite par un jet de Volonté. L'action perd tous les traits correspondant aux types de dégâts qu'elle n'inflige plus."
  },
  {
    "key" : "metal",
    "name" : "Métal",
    "description" : "Les effets dotés du trait métal conjurent ou manipulent le métal. Ceux qui manipulent le métal n'ont aucun effet dans une zone dépourvue de métal. Les créatures dotées de ce trait sont principalement constituées de métal ou ont un lien avec le métal magique."
  },
  {
    "key" : "polymorph",
    "name" : "Métamorphose",
    "description" : "Ces effets transforment complètement une cible pour qu'elle adopte une nouvelle forme. Une cible ne peut pas être sous l'effet de plus d'une métamorphose au même instant. Si elle vient à être sous l'effet d'un autre, le second effet tente de contrer le premier. S'il y parvient, il prend effet et en cas d'échec, le sort n'a pas d'effet sur la cible. Toutes les <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappes</div> accordées par un effet de métamorphose sont magiques. Sauf indication contraire, un sort de métamorphose ne permet pas de prendre l'apparence d'une créature individuelle précise. Si vous prenez une forme de combat avec un sort de métamorphose, les statistiques spéciales ne peuvent être ajustées que par des pénalités et des bonus de circonstances et de statut. Sauf indication contraire, la forme de combat vous empêche de lancer des sorts, de parler et d'utiliser la plupart des actions de manipulation nécessitant des mains (en cas de doute au fait de pouvoir, c'est au MJ de décider). Votre équipement est absorbé dans votre nouvelle forme. Les capacités constantes de votre équipement fonctionne toujours mais vous ne pouvez pas activer d'objet. Vous perdez vos Vitesses et obtenez ceux de la forme de combat. Si un effet de métamorphose augmente votre taille, vous devez avoir la place pour vous allonger à l'intérieur, sinon l'effet est interrompu."
  },
  {
    "key" : "minotaur",
    "name" : "Minotaure",
    "description" : "Les minotaures sont des humanoïdes bovins cornus qui maîtrisent les labyrinthes et les énigmes."
  },
  {
    "key" : "incapacitation",
    "name" : "Mise hors de combat",
    "description" : "Une capacité dotée de ce trait peut mettre un personnage hors de combat ou même le tuer, mais il est plus difficile à utiliser contre une créature plus puissante. Si un sort est doté du trait mise hors de combat, toute créature dont le niveau est supérieur au double du rang du sort considère le résultat de son test pour éviter d'être mise hors de combat comme étant d'un degré de succès supérieur au résultat obtenu ou considère le résultat de tout test de l'incantateur pour la mettre hors de combat comme étant d'un degré de succès inférieur au résultat obtenu. Pour tout autre effet doté du trait mise hors de combat, une créature de plus haut niveau que l'objet, la créature ou le danger qui génère l'effet bénéficie des mêmes avantages."
  },
  {
    "key" : "missive",
    "name" : "Missive",
    "description" : "Une missive est une page de correspondance magique qui doit être fabriquée et composée avant de pouvoir être activée. Toutes les missives possèdent les traits missive et consommable. Les missives sont souvent fabriquées à partir de papier, de parchemin ou de vélin, mais tout autre matériau fin et portable sur lequel on peut écrire ou que l'on peut embosser peut être transformé en missive. Après avoir été fabriquée, la missive est une feuille blanche jusqu'à ce qu'un message y soit composé, complétant ainsi sa magie."
  },
  {
    "key" : "modification",
    "name" : "Modification",
    "description" : "Un don avec ce trait altère la construction de votre innovation. Si vous disposez de la caractéristique de classe reconfigurer, vous pouvez procéder au réapprentissage d'un tel don plus facilement."
  },
  {
    "key" : "modular",
    "name" : "Modulaire",
    "description" : "L'arme possède plusieurs configurations parmi lesquelles vous pouvez choisir en utilisant une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div>. En général, le passage d'une configuration à une autre d'une arme configurable lui permet d'infliger différents types de dégâts (énumérés dans le trait, comme \"configurable C, P ou T\"), mais il est possible que la description d'une arme configurable puisse énumérer des combinaisons plus complexes."
  },
  {
    "key" : "monk",
    "name" : "Moine",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Moine. Une arme avec ce trait est utilisée d'abord par les moines."
  },
  {
    "key" : "mummy",
    "name" : "Momie",
    "description" : "Une momie est une créature morte-vivante créée à partir d'un cadavre préservé."
  },
  {
    "key" : "mounted",
    "name" : "Monté",
    "description" : "Les armes de siège montées occupent une certaine taille et un certain espace et ont généralement des statistiques qui leur permettent d'être attaquées. Elles sont utilisées pour les guerres à grande échelle."
  },
  {
    "key" : "mountedonatripodorbracket",
    "name" : "Monté sur un trépied ou un support",
    "description" : ""
  },
  {
    "key" : "morlock",
    "name" : "Morlock",
    "description" : "Les morlocks sont une famille d'humanoïdes pâles et habitant les sous-sols qui, il y a des générations, étaient auparavant des humains."
  },
  {
    "key" : "death",
    "name" : "Mort",
    "description" : "Un effet doté du trait mort vous tue instantanément s'il vous réduit à 0 PV. Certains effets de mort peuvent vous rapprocher du seuil de la mort ou vous tuer sur-le-champ sans avoir besoin de vous réduire à 0 PV."
  },
  {
    "key" : "certainkill",
    "name" : "Mort définitive",
    "description" : "Le Gardien de la Lumière peut utiliser un certain nombre d'arts de mort définitive tant qu'il se trouve dans le phare de verre. Ces capacités, qui possèdent le trait mort définitive provoquent des distorsions évidentes dans le tissu du phare lorsque l'utilisateur fait appel à sa technique. Cependant, comme chaque technique nécessite que l'un des Gardiens de Lumière prenne temporairement le contrôle du demi-plan du reste de l'équipe, Un seul d'Art de mort définitive peut être utilisé par n'importe lequel des Gardiens de la Lumière au cours d'un round donné."
  },
  {
    "key" : "undead",
    "name" : "Mort-vivant",
    "description" : "Une fois vivantes, ces créatures ont été imprégnées après la mort d'énergie du vide et d'une magie corruptrice de l'âme impie. Lorsqu'elle est réduite à 0 point de vie, une créature morte-vivante est détruite. Les morts-vivants sont blessés par l'énergie de vitalité et sont soignés par l'énergie du vide et ne tirent pas parti des effets de guérison de vitalité."
  },
  {
    "key" : "deadly",
    "name" : "Mortel",
    "description" : "Sur un coup critique, l'arme ajoute un dé de dégâts d'arme du type de dé indiqué. Il est lancé après avoir doublé les dégâts de l'arme. Cela passe à deux dés si l'arme porte une rune de frappe supérieure et trois dés si l'arme porte une rune de frappe majeure. Par exemple, une rapière avec une rune de frappe supérieure inflige 2d8 points de dégâts perforants supplémentaires en cas de coup critique. Une capacité modifiant le type de dés de dégâts normaux de l'arme ne modifie pas le type de son dé mortel."
  },
  {
    "key" : "deadly2d10",
    "name" : "Mortel 2d10",
    "description" : ""
  },
  {
    "key" : "deadly2d12",
    "name" : "Mortel 2d12",
    "description" : ""
  },
  {
    "key" : "deadly2d4",
    "name" : "Mortel 2d4",
    "description" : ""
  },
  {
    "key" : "deadly2d6",
    "name" : "Mortel 2d6",
    "description" : ""
  },
  {
    "key" : "deadly2d8",
    "name" : "Mortel 2d8",
    "description" : ""
  },
  {
    "key" : "deadly3d10",
    "name" : "Mortel 3d10",
    "description" : ""
  },
  {
    "key" : "deadly3d12",
    "name" : "Mortel 3d12",
    "description" : ""
  },
  {
    "key" : "deadly3d4",
    "name" : "Mortel 3d4",
    "description" : ""
  },
  {
    "key" : "deadly3d6",
    "name" : "Mortel 3d6",
    "description" : ""
  },
  {
    "key" : "deadly3d8",
    "name" : "Mortel 3d8",
    "description" : ""
  },
  {
    "key" : "deadly4d10",
    "name" : "Mortel 4d10",
    "description" : ""
  },
  {
    "key" : "deadly4d12",
    "name" : "Mortel 4d12",
    "description" : ""
  },
  {
    "key" : "deadly4d4",
    "name" : "Mortel 4d4",
    "description" : ""
  },
  {
    "key" : "deadly4d6",
    "name" : "Mortel 4d6",
    "description" : ""
  },
  {
    "key" : "deadly4d8",
    "name" : "Mortel 4d8",
    "description" : ""
  },
  {
    "key" : "deadlyd10",
    "name" : "Mortel d10",
    "description" : ""
  },
  {
    "key" : "deadlyd12",
    "name" : "Mortel d12",
    "description" : ""
  },
  {
    "key" : "deadlyd4",
    "name" : "Mortel d4",
    "description" : ""
  },
  {
    "key" : "deadlyd6",
    "name" : "Mortel d6",
    "description" : ""
  },
  {
    "key" : "deadlyd8",
    "name" : "Mortel d8",
    "description" : ""
  },
  {
    "key" : "mortic",
    "name" : "Mortifié",
    "description" : "Les mortiques sont des humanoïdes vivants qui sont proches de la mort-vivance. Ils possèdent une vision dans le noir, une guérison du vide et des vulnérabilités à la terre sacrée et ils peuvent devenir des morts-vivants en retenant leur respiration."
  },
  {
    "key" : "moyishuu",
    "name" : "Moyishuu",
    "description" : "A creature with this trait is a member of the moyishuu ancestry. They are insightful fey with colorful skin and crystalline hair who can sense, emulate, and harness emotions. An ability with this trait can be used or selected only by moyishuus."
  },
  {
    "key" : "multiclass",
    "name" : "Multiclasse",
    "description" : "Les archétypes dotés du trait multiclasse représentent la diversification de votre formation dans les spécialités d'une autre classe. Vous ne pouvez sélectionner un don de dévouement lié à un archétype de classe que si vous appartenez à la classe du même nom."
  },
  {
    "key" : "traversal",
    "name" : "Multimodal",
    "description" : ""
  },
  {
    "key" : "witchwarper",
    "name" : "Multiversaliste",
    "description" : ""
  },
  {
    "key" : "munavri",
    "name" : "Munavri",
    "description" : "Humanoïdes amicaux vivants en Ombreterre, les munavris possèdent de puissantes capacités télékinésiques et psychiques."
  },
  {
    "key" : "mutagen",
    "name" : "Mutagène",
    "description" : "Un élixir doté du trait mutagène métamorphose temporairement le corps du sujet et altère son esprit. Un mutagène crée toujours un ou plusieurs effets bénéfiques accompagnés d'un ou plusieurs effets néfastes. Les mutagènes sont des effets de métamorphose, ce qui signifie que vous pouvez seulement bénéficier des effets d'un seul à la fois."
  },
  {
    "key" : "spellshape",
    "name" : "Mutamagie",
    "description" : "Les actions de mutamagie influencent les propriétés de vos sorts. Vous devez utiliser une action de mutamagie directement avant de lancer le sort que vous souhaitez modifier. Si vous utilisez une action (y compris les actions gratuites et les réactions) autre que le lancement d'un sort directement après, vous perdez le bénéfice de l'action de mutamagie. L'avantage est également perdu si votre tour se termine avant que vous n'ayez lancé le sort. Tout effet supplémentaire ajouté par une action de mutamagie fait partie de l'effet du sort, et non de l'action de mutamagie elle-même."
  },
  {
    "key" : "mutant",
    "name" : "Mutant",
    "description" : "Le monstre a muté ou évolué, ce qui lui permet de bénéficier d'avantages et d'inconvénients, voire des deux."
  },
  {
    "key" : "mystic",
    "name" : "Mystique",
    "description" : ""
  },
  {
    "key" : "mythic",
    "name" : "Mythique",
    "description" : "Les options avec ce trait accordent ou utilisent le pouvoir mythique. Les dons avec le trait mythique ne peuvent être pris que par des personnages mythiques qui sont typiquement des personnages disposant d'un Appel mythique.\n\nLes monstres avec le trait mythique ont accès à une réserve de Points Mythiques et sont particulièrement puissants pour des créatures de leur niveau. De nombreux monstres mythiques sont soit résistants, soit totalement immunisés contre les attaques provenant de créatures et d'armes non mythiques.\n\nLes sorts ayant le trait mythique nécessitent la dépense d'un Point Mythique pour être lancés et les objets ayant le trait mythique nécessitent de dépenser un Point Mythique pour pouvoir utiliser leurs capacités activées.\n\nLes armes avec le trait mythique franchissent les résistances et immunités des monstres mythiques."
  },
  {
    "key" : "naari",
    "name" : "Naari",
    "description" : ""
  },
  {
    "key" : "nagaji",
    "name" : "Nagaji",
    "description" : "Une ascendace traditionaliste avec des traits reptiliens et des têtes serpentines."
  },
  {
    "key" : "dwarf",
    "name" : "Nain",
    "description" : "Une créature avec ce trait est un membre de l'ascendance naine. Les nains sont un peuple de gens robustes qui vivent souvent sous terre et possèdent typiquement vision dans le noir. Une capacité avec ce trait peut être utilisée ou sélectionnées seulement par les nains. Un objet avec ce trait est créé et utilisé par les nains."
  },
  {
    "key" : "nanite",
    "name" : "Nanite",
    "description" : ""
  },
  {
    "key" : "sporeborn",
    "name" : "Né de spore",
    "description" : ""
  },
  {
    "key" : "necrograft",
    "name" : "Nécrogreffe",
    "description" : ""
  },
  {
    "key" : "wight",
    "name" : "Nécrophage",
    "description" : "Un nécrophage est une créature morte-vivante qui draine la vie et veille sur un lieu funéraire."
  },
  {
    "key" : "nephilim",
    "name" : "Néphilim",
    "description" : "Une créature possédant ce trait possède l'héritage polyvalent du néphilim. Les néphilims sont des scions descendants d'êtres immortels venant d'autres plans. Une capacité avec ce trait ne peut être utilisée ou sélectionnée que par un néphilim."
  },
  {
    "key" : "suppressed",
    "name" : "Neutralisé",
    "description" : "Les créatures neutralisées par un soldat peuvent se voir infliger des états supplémentaires et d'autres effets négatifs en utilisant des dons possédant le trait neutralisé. Un soldat ne peut appliquer qu'un seul don de ce genre chaque fois qu'il utilise une action qui confère le trait neutralisé"
  },
  {
    "key" : "nindoru",
    "name" : "Nindoru",
    "description" : "Les nindorus sont des fiélons chaotiques mauvais qui sont tirés de la corruption du cycle des âmes réincarnées et qui vivent dans l'Univers. Bien qu'ils partagent souvent des éléments dans leur apparence qui les font paraître morts-vivants, ils sont néanmoins des êtres vivants. La plupart des nindorus possèdent vision dans le noir, sont imunisés aux effets de mort, possèdent une faiblesse à l'argent et possèdent la capacité de manifester des objets et des créatures tirés de leurs pensées."
  },
  {
    "key" : "truename",
    "name" : "Nom véritable",
    "description" : "Certains sorts, dons et objets possèdent le trait nom véritable. Ce trait signifie que vous devez connaître le nom véritable d'une créature pour les utiliser."
  },
  {
    "key" : "untyped",
    "name" : "Non typé",
    "description" : ""
  },
  {
    "key" : "nonlethal",
    "name" : "Non-létal",
    "description" : "Les attaques avec cette arme sont non-létales et employées pour assommer des créatures au lieu de les tuer. Vous pouvez utiliser une arme non-létale pour effectuer une attaque létale avec une pénalité de -2."
  },
  {
    "key" : "novian",
    "name" : "Novien",
    "description" : "A creature with this trait is a member of the novian ancestry. They are tiny floating suns born from the death of a star who emit powerful gravitational fields. An ability with this trait can be used or selected only by novians."
  },
  {
    "key" : "swarm",
    "name" : "Nuée",
    "description" : "Une nuée est un amas ou un nuage de créatures qui fonctionnent comme un unique monstre. La taille de son entrée donne la taille de la masse entière, bien que, pour la plupart des nuées, les créatures individuelles qui composent sa masse soient Très petites. Une nuée peut occuper le même espace que les autres créatures et doit le faire en vue d'utiliser son action qui inflige des dégâts. Une nuée présente généralement une faiblesse contre les effets qui infligent des dégâts sur une zone (comme les sorts de zone et les armes à éclaboussure). Les nuées sont immunisées contre les états Agrippé, <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'HYNhdaPtF1QmQbR3', 'param__object__label': this.textContent})\">À terre</div> et Entravé."
  },
  {
    "key" : "nymph",
    "name" : "Nymphe",
    "description" : "Cette famille de belles créatures féeriques possède des liens puissants avec les endroits naturels."
  },
  {
    "key" : "occult",
    "name" : "Occulte",
    "description" : "Cette magie provient de la tradition occulte, faisant appel à des mystères étranges et éphémères. Tout ce qui possède ce trait est magique. Une créature possédant ce trait est principalement constituée ou présente un fort lien avec la magie occulte."
  },
  {
    "key" : "olfactory",
    "name" : "Olfactif",
    "description" : "Un effet olfactif ne peut affecter qu'une créature qui peut le sentir. Cela ne s'applique qu'à la partie olfactive de l'effet, déterminé par le MJ."
  },
  {
    "key" : "shadow",
    "name" : "Ombre",
    "description" : "Cette magie implique les ombres ou l'énergie du Nébulmonde."
  },
  {
    "key" : "shade",
    "name" : "Ombreux",
    "description" : "Les ombreux sont des âmes mortelles qui ont été jugées puis transformées en créatures originaires d'autres plans. Les pétitionnaires peuvent survivre aux effets environnementaux de base de leur plan d'origine."
  },
  {
    "key" : "undine",
    "name" : "Ondin",
    "description" : "Un type de descendant de génie issu d'un être du Plan de l'Eau."
  },
  {
    "key" : "oni",
    "name" : "Oni",
    "description" : "Les onis sont une famille de géants brutaux capables de changer de forme qui étaient jadis des kamis."
  },
  {
    "key" : "worneyepiece",
    "name" : "Optique portée",
    "description" : ""
  },
  {
    "key" : "oracle",
    "name" : "Oracle",
    "description" : "Cela indique des capacités de la classe d'oracle."
  },
  {
    "key" : "oread",
    "name" : "Oréade",
    "description" : "Un type de descendant de génie issu d'un être du plan de la Terre."
  },
  {
    "key" : "orocoran",
    "name" : "Orocorien",
    "description" : "A creature with this trait is a member of the orocoran ancestry. They are spindly aberrations mutated by the eldritch fluids of Aucturn who yearn for a new identity. An ability with this trait can be used or selected only by orocorans."
  },
  {
    "key" : "orc",
    "name" : "Orque",
    "description" : "Une créature avec ce trait est un membre de l'ascendance orque. Ce peuple à peau verte a tendance à posséder vision dans le noir. Une arme avec ce trait est une arme que les orcs fabriquent et utilisent."
  },
  {
    "key" : "osharu",
    "name" : "Osharu",
    "description" : "A creature with this trait is a member of the osharu ancestry. They are sluglike humanoids that can swim and excrete sticky slime. They spend their lives amassing knowledge. An ability with this trait can be used or selected only by osharus."
  },
  {
    "key" : "paaridar",
    "name" : "Paaridar",
    "description" : "Un paaridar est un humanoïde qui a acquis des aspects physiques et des capacités d'une bête puissante par le biais de rituels magiques corrompus."
  },
  {
    "key" : "pahtra",
    "name" : "Pahtra",
    "description" : ""
  },
  {
    "key" : "palinthanos",
    "name" : "Palinthanos",
    "description" : "Lorsqu'un événement cosmique comme la Godsrain perturbe tout ce qui existe, le Fleuve des Âmes s'écoule parfois en sens inverse pendant un bref instant, littéralement, sous l'effet de l'onde de choc. Les âmes réticentes et confuses qui sont forcées de reculer suffisamment loin peuvent faire l'expérience atroce d'endurer la mort à rebours dans le temps. Certaines de ces âmes parviennent à réintégrer le Fleuve une fois que l'écoulement redevient normal, mais celles qui sont bloquées sur les rives métaphoriques des vivants peuvent devenir des palinthanos : de puissants morts-vivants nés de leur mort inversée qui luttent futilement jusqu'à leur bannissement prédestiné en retour dans le Fleuve."
  },
  {
    "key" : "parry",
    "name" : "Parade",
    "description" : "Cette arme peut être utilisée de manière défensive pour bloquer les attaques. Si vous êtes au moins qualifié avec cette arme, lorsque vous la maniez, vous pouvez utiliser une unique action pour positionner votre arme de manière défensive, ce qui vous permet d'obtenir un bonus de circonstances de +1 à la CA jusqu'au début de votre prochain tour."
  },
  {
    "key" : "scroll",
    "name" : "Parchemin",
    "description" : "Un parchemin contient un unique sort que vous pouvez lancer sans utiliser d'emplacement de sort."
  },
  {
    "key" : "lozenge",
    "name" : "Pastille",
    "description" : "Vous activez une pastille alchimique en la mettant dans votre bouche. Elle y reste, se dissout lentement et libère ses ingrédients au fil du temps. Vous pouvez mordre une pastille pour obtenir un effet secondaire. L'action qui en découle est indiquée dans l'objet. Dès que cet effet secondaire est terminé, la pastille est épuisée et les avantages que vous en tirez prennent fin. Vous pouvez boire des élixirs, des potions et des boissons en gardant une pastille dans la bouche, mais vous ne pouvez pas bénéficier de plus d'une pastille à la fois. Si vous avez deux pastilles dans la bouche en même temps, les deux deviennent inertes. Vous pouvez également recracher une pastille en une seule action pour mettre fin à son effet et la rendre inerte. Une pastille se dissout grâce à ses ingrédients alchimiques, elle fonctionne donc généralement même si vous n'avez pas de salive."
  },
  {
    "key" : "forceful",
    "name" : "Percutant",
    "description" : "Cette arme devient plus dangereuse à mesure qu'elle gagne de l'élan. Lorsque vous attaquez plus d'une fois avec elle lors de votre tour, la deuxième attaque obtient un bonus de circonstances aux dégâts égal au nombre de dés de dégâts de l'arme et chaque attaque ultérieure obtient un bonus de circonstances aux dégâts égal au double du nombre de dés de dégâts de l'arme."
  },
  {
    "key" : "piercing",
    "name" : "Perforant",
    "description" : ""
  },
  {
    "key" : "infusion",
    "name" : "Perfusion",
    "description" : "Les actions avec le trait perfusion modifient vos impulsions de kinéticiste. Vous devez utiliser une action de perfusion directement avant l'action d'impulsion que vous voulez modifier. Si vous utilisez une action (y compris les actions gratuites et les réactions) autre qu'une action d'impulsion directement après, vous perdez les bénéfices de l'action de perfusion. Tout effet supplémentaire ajouté par une action de perfusion fait partie de l'effet d'impulsion et non de l'action de perfusion elle-même."
  },
  {
    "key" : "press",
    "name" : "Persévérer",
    "description" : "Les actions dotées de ce trait vous permettent de donner une suite à vos précédentes attaques. Une action dotée du trait persévérer peut être utilisée uniquement lorsque vous êtes affecté par une pénalité d'attaques multiples. Vous ne pouvez pas entreprendre une telle action en dehors de votre tour, même si vous utilisez l'activité <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'dLgAMt3TbkmLkUqE', 'param__object__label': this.textContent})\">Préparer</div>. Certaines actions dotées du trait persévérer confèrent également un effet en cas d'échec. Les effets qui sont ajoutés en cas d'échec ne s'appliquent pas en cas d'échec critique. Si votre action dotée du trait persévérer est un succès, vous pouvez choisir d'appliquer l'effet d'échec à la place (par exemple, vous pouvez faire ce choix quand une attaque n'inflige aucun dégât à cause d'une résistance)."
  },
  {
    "key" : "personawildcard",
    "name" : "Personnage : l'électron libre",
    "description" : "Le public vous perçoit comme une source de fantaisie, d'idées extravagantes et de comédie dans le groupe mais cette réputation est une épée à double tranchant car certains vous considèrent également comme un fardeau ou une personne non fiable."
  },
  {
    "key" : "personascholar",
    "name" : "Personnage : l'érudit",
    "description" : "Le public vous considère comme celui qui résoud les problèmes et le cerveau du groupe même si certains vous perçoivent également comme arrogant ou incapable d'accomplir des tâches physiques."
  },
  {
    "key" : "personaleader",
    "name" : "Personnage : le chef",
    "description" : "Le public vous perçoit comme le chef du groupe mais certains vous considèrent également comme trop effronté ou même pompeux."
  },
  {
    "key" : "personawarrior",
    "name" : "Personnage : le combattant",
    "description" : "Le public pense que vous êtes le dur du groupe, la personne qui excelle au combat mais est aussi parfois considérée comme cruelle, grossière ou même un harceleur."
  },
  {
    "key" : "personaflirt",
    "name" : "Personnage : le dragueur",
    "description" : "Le public vous perçoit comme le plus romantique du groupe et vous pouvez être considéré comme un séducteur ou un prétendant insipide qui se contente de son apparence et n'apporte rien de valable à la fête."
  },
  {
    "key" : "personaguardian",
    "name" : "Personnage : le gardien",
    "description" : "Le public vous perçoit comme le guérisseur et protecteur du groupe, mais certains peuvent aussi vous considérer comme ayant un cœur trop tendre et doux pour être un \"véritable héros\"."
  },
  {
    "key" : "personaunderdog",
    "name" : "Personnage : le perdant",
    "description" : "Le public vous perçoit comme un \"poisson hors de l'eau\", une personne qui a accidentellement été aspirée par le groupe et qui réussit toujours à triompher mais qui est parfois considéré comme un maillon faible ou un perdant."
  },
  {
    "key" : "personascoundrel",
    "name" : "Personnage : le scélérat",
    "description" : "Le public est convaincu que vous êtes le \"mauvais garçon\" ou la \"mauvaise fille\" du groupe qui s'occupe des choses déplaisantes qui nécessitent d'être faites mais qui est parfois considéré comme un criminel ou un traître potentiel pour le groupe."
  },
  {
    "key" : "ponderous",
    "name" : "Pesante",
    "description" : "Cette armure comporte des parties amovibles ou d'autres éléments complexes allongeant le temps de réaction initiale de celui qui la porte. Lorsque vous portez cette armure, vous subissez une pénalité d'objet de -1 à vos jets d'initiative. Si votre modificateur de Force est inférieur à celui requis par l'armure, cette pénalité est égale à la pénalité d'armure au test si cette dernière est pire."
  },
  {
    "key" : "blight",
    "name" : "Pestilence",
    "description" : "Les pestilences sont des corruptions du courroux de la nature."
  },
  {
    "key" : "petitioner",
    "name" : "Pétitionnaire",
    "description" : ""
  },
  {
    "key" : "uncommon",
    "name" : "Peu courant",
    "description" : "Un objet peu courant est accessible à ceux qui ont suivi un entraînement particulier, grandi au sein d'une culture spécifique ou qui viennent d'une région spécifique. Certains choix de personnage donnent accès à des options peu courantes et le MJ peut choisir d'autoriser chacun à y avoir accès. On en sait moins sur les créatures peu courantes que sur les créatures ordinaires. Elles ne peuvent généralement pas être convoquées. Le DD des tests permettant de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '1OagaWtBpVXExToo', 'param__object__label': this.textContent})\">Se souvenir</div> d'informations sur cette créature est augmenté de 2."
  },
  {
    "key" : "vorpalfear",
    "name" : "Peur du vorpal",
    "description" : ""
  },
  {
    "key" : "physical",
    "name" : "Physique",
    "description" : ""
  },
  {
    "key" : "trap",
    "name" : "Piège",
    "description" : "Un danger ou un objet doté de ce trait a été conçu pour mettre des bâtons dans les roues des intrus."
  },
  {
    "key" : "snare",
    "name" : "Piège artisanal",
    "description" : "Les pièges artisanaux sont généralement fabriqués par les rôdeurs. Ils suivent des règles spéciales qui leur permettent d'être construits rapidement et utilisés sur le champ de bataille."
  },
  {
    "key" : "whetstone",
    "name" : "Pierre à aiguiser",
    "description" : "Une pierre à aiguiser est un objet consommable amélioré par magie conçu pour accroître l'efficacité d'une arme"
  },
  {
    "key" : "plant",
    "name" : "Plante",
    "description" : "Les créatures végétales sont dotées du trait plante. Elles sont à distinguer des plantes normales. Les effets magiques avec ce trait manipulent ou invoquent les plantes ou la matière végétale d'une manière ou d'une autre. Ceux qui manipulent les plantes n'ont aucun effet dans une zone sans plantes."
  },
  {
    "key" : "wornbeltpouch",
    "name" : "Poche de ceinture portée",
    "description" : ""
  },
  {
    "key" : "poison",
    "name" : "Poison",
    "description" : "Un effet doté de ce trait inocule un poison ou inflige des dégâts de poison. Un objet doté de ce trait est empoisonné et peut être à l'origine d'une affliction."
  },
  {
    "key" : "polymer",
    "name" : "Polymère",
    "description" : ""
  },
  {
    "key" : "versatile",
    "name" : "Polyvalent",
    "description" : "Une arme polyvalente peut être utilisée pour infliger un type de dégâts différent de celui indiqué dans l'entrée Dégâts. Ce trait indique le type de dégâts alternatif. Par exemple, une arme Perforante Polyvalente T peut être utilisée pour infliger des dégâts Perforants ou Tranchants. Vous choisissez le type de dégâts chaque fois que vous effectuez une attaque."
  },
  {
    "key" : "versatilex",
    "name" : "Polyvalent {x}",
    "description" : ""
  },
  {
    "key" : "versatileacid",
    "name" : "Polyvalent acide",
    "description" : ""
  },
  {
    "key" : "versatileb",
    "name" : "Polyvalent C",
    "description" : ""
  },
  {
    "key" : "versatileelectricity",
    "name" : "Polyvalent électricité",
    "description" : ""
  },
  {
    "key" : "versatilefire",
    "name" : "Polyvalent feu",
    "description" : ""
  },
  {
    "key" : "versatileforce",
    "name" : "Polyvalent force",
    "description" : ""
  },
  {
    "key" : "versatilecold",
    "name" : "Polyvalent froid",
    "description" : ""
  },
  {
    "key" : "versatilemental",
    "name" : "Polyvalent mental",
    "description" : ""
  },
  {
    "key" : "versatilep",
    "name" : "Polyvalent P",
    "description" : ""
  },
  {
    "key" : "versatilepoison",
    "name" : "Polyvalent Poison",
    "description" : ""
  },
  {
    "key" : "versatilesonic",
    "name" : "Polyvalent son",
    "description" : ""
  },
  {
    "key" : "versatilespirit",
    "name" : "Polyvalent spirituel",
    "description" : ""
  },
  {
    "key" : "versatiles",
    "name" : "Polyvalent T",
    "description" : ""
  },
  {
    "key" : "versatilevoid",
    "name" : "Polyvalent vide",
    "description" : ""
  },
  {
    "key" : "versatilevitality",
    "name" : "Polyvalent vitalité",
    "description" : ""
  },
  {
    "key" : "portable",
    "name" : "Portable",
    "description" : "Les engins de siège portables, tels que les béliers, peuvent être aisément transportés et avoir un rôle à la fois dans la guerre et dans des conflits plus petits ou au cours de l'exploration."
  },
  {
    "key" : "worn",
    "name" : "Porté",
    "description" : ""
  },
  {
    "key" : "wornonbelt",
    "name" : "Porté à la ceinture",
    "description" : ""
  },
  {
    "key" : "wornonwrists",
    "name" : "Porté aux poignets",
    "description" : ""
  },
  {
    "key" : "wornandattachedtotwoweapons",
    "name" : "Porté et attaché à deux armes",
    "description" : ""
  },
  {
    "key" : "wornoronehand",
    "name" : "Porté ou tenu dans une main",
    "description" : ""
  },
  {
    "key" : "wornunderarmor",
    "name" : "Porté sous une armure légère ou des vêtements",
    "description" : ""
  },
  {
    "key" : "range",
    "name" : "Portée",
    "description" : "Ces attaques vont soit indiquer une portée finie soit un facteur de portée, lequel suit les règles normales des facteurs de portée."
  },
  {
    "key" : "possession",
    "name" : "Possession",
    "description" : "Les effets dotés de ce trait permettent à une créature de projeter son esprit dans une cible. Une créature immunisée contre les effets mentaux ne peut pas utiliser un effet de possession. Quand une créature possède une cible, le corps d'origine du possesseur est inconscient (et ne peut pas se réveiller normalement), sauf si l'effet de possession lui permet de pénétrer physiquement dans sa cible. Quand la cible subit des dégâts, le possesseur en subit la moitié sous la forme de dégâts mentaux. Le possesseur perd tous les avantages liés aux sorts ou pouvoirs actifs qui affectent son enveloppe physique, mais il bénéficie en contrepartie de tous les avantages liés aux sorts et pouvoirs qui affectent l'enveloppe physique de sa cible. Un possesseur peut utiliser tous les pouvoirs purement physiques de sa cible. Il ne peut par contre pas utiliser ses propres pouvoirs, à l'exception de ses sorts et de ses pouvoirs purement mentaux. Le MJ décide si un pouvoir est purement physique ou mental. Le possesseur utilise le modificateur d'attaque, la CA, le jet de Vigueur, le jet de Réflexes, la Perception et les compétences physiques de sa cible. Il conserve cependant son propre jet de Volonté, ses compétences mentales, ses jets d'attaques de sorts et son DD de sorts. Les avantages conférés par les objets investis s'appliquent en fonction de la situation : le possesseur bénéficie de ses propres objets investis quand il utilise ses caractéristiques et des objets investis de la créature possédée quand il utilise les caractéristiques de cette dernière. Le possesseur ne gagne aucun des avantages liés aux sorts qui affectent seulement l'incantateur, car il ne se trouve pas dans son propre corps. Le possesseur doit utiliser ses propres actions pour faire agir la créature possédée. Si le possesseur se trouve réduit à 0 point de vie par une combinaison de dégâts infligés à son enveloppe corporelle et de dégâts mentaux subis par l'intermédiaire de la possession, il se trouve alors Assommé et la possession prend immédiatement fin. Si la cible se trouve réduite à 0 point de vie en premier, le possesseur a le choix entre perdre connaissance avec le corps et continuer de le posséder ou mettre fin à l'effet par une action gratuite et retourner dans son propre corps. Si la cible meurt, la possession prend immédiatement fin et le possesseur est Étourdi pendant 1 minute."
  },
  {
    "key" : "stance",
    "name" : "Posture",
    "description" : "Une posture est une stratégie de combat générale que vous adoptez en effectuant une action dotée du trait posture, puis conservez pendant un certain temps. Vous conservez votre posture jusqu'à ce que vous soyez Assommé, jusqu'à ce que les conditions qui lui sont associées (s'il y en a) ne soient plus respectées ou jusqu'à ce que vous adoptiez une nouvelle posture. Après avoir utilisé une action dotée du trait posture, vous ne pouvez pas entreprendre une autre action de ce type pendant 1 round. Vous ne pouvez adopter ou conserver une posture que lors du mode rencontre."
  },
  {
    "key" : "potion",
    "name" : "Potion",
    "description" : "Une potion est un liquide magique qui s'active quand vous le consommez."
  },
  {
    "key" : "poppet",
    "name" : "Poupée",
    "description" : "Une créature avec ce trait est un membre de l'ascendance poupée."
  },
  {
    "key" : "rangedshove",
    "name" : "Poussée à distance",
    "description" : "Cette arme peut être utilisée pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '7blmbDrQFNfdT731', 'param__object__label': this.textContent})\">Pousser</div> avec la compétence Athlétisme à une distance égale au prmier facteur de portée de l'arme. Le test de compétence subit une pénalité de circonstances de -2. Vous pouvez ajouter le bonus d'objet de l'arme comme un bonus au test."
  },
  {
    "key" : "shove",
    "name" : "Pousser",
    "description" : "Vous pouvez utiliser cette arme pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '7blmbDrQFNfdT731', 'param__object__label': this.textContent})\">Pousser</div> avec la compétence Athlétisme, même si vous n'avez pas de main libre. Ce trait utilise l'allonge de l'arme (si elle est différente de la vôtre) et ajoute le bonus d'objet de l'arme aux jets d'attaque en tant que bonus d'objet au test d'Athlétisme. Si vous obtenez un échec critique sur un test visant à <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '7blmbDrQFNfdT731', 'param__object__label': this.textContent})\">Pousser</div> avec l'arme, vous pouvez lâcher cette dernière pour subir les effets d'un échec plutôt que ceux d'un échec critique."
  },
  {
    "key" : "precious",
    "name" : "Précieux",
    "description" : "Les matériaux de valeur qui possèdent des propriétés spéciales sont dotés du trait précieux. Ils peuvent être utilisés à la place de matériaux de base pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'rmwa3OyhTZ2i2AHl', 'param__object__label': this.textContent})\">Fabriquer</div> des objets."
  },
  {
    "key" : "prediction",
    "name" : "Prédiction",
    "description" : "Les effets dotés de ce trait permettent de déterminer ce qui va probablement se produire dans un proche futur. La majorité des prédictions sont des divinations."
  },
  {
    "key" : "brace",
    "name" : "Préparation",
    "description" : "Une arme préparée est efficace pour blesser les adversaires en mouvement. Lorsque vous vous êtes Préparé pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frapper</div> un adversaire qui se déplace dans votre allonge, jusqu'au début de votre prochain tour, les <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappes</div> portées avec l'arme préparée infligent 2 points de dégâts de précision supplémentaires pour chaque dé de dégâts d'arme dont elle dispose."
  },
  {
    "key" : "cleric",
    "name" : "Prêtre",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Prêtre."
  },
  {
    "key" : "primal",
    "name" : "Primordial",
    "description" : "Cette magie provient de la tradition primordiale, qui repose sur le monde naturel et l'instinct. Tout ce qui possède ce trait est magique. Une créature possédant ce trait est principalement constituée ou possède un lien fort avec la magie primordiale."
  },
  {
    "key" : "backswing",
    "name" : "Prise d'élan",
    "description" : "Vous pouvez utiliser l'élan d'une attaque manquée avec cette arme pour préparer la suivante. Après avoir raté votre attaque avec cette arme durant votre tour, vous obtenez un bonus de circonstances de +1 sur votre prochaine attaque avec cette arme avant la fin de votre tour."
  },
  {
    "key" : "prismeni",
    "name" : "Prismeni",
    "description" : "A creature with this trait has the prismeni versatile heritage. An ability with this trait can be used or selected only by prismeni."
  },
  {
    "key" : "professionalcrafting",
    "name" : "Professionnel (Artisanat)",
    "description" : ""
  },
  {
    "key" : "professionaldeception",
    "name" : "Professionnel (Duperie)",
    "description" : ""
  },
  {
    "key" : "professionalcomputers",
    "name" : "Professionnel (Informatique)",
    "description" : ""
  },
  {
    "key" : "professionalperformance",
    "name" : "Professionnel (Représentation)",
    "description" : ""
  },
  {
    "key" : "propulsive",
    "name" : "Propulsif",
    "description" : "Vous ajoutez la moitié de votre modificateur de Force (s'il est positif) aux dégâts infligés avec une arme à distance propulsive. Si vous avez un modificateur de Force négatif, vous ajoutez à la place votre modificateur de Force complet."
  },
  {
    "key" : "protean",
    "name" : "Protéen",
    "description" : "Une famille de veilleurs apparus dans le Maelström, ces créatures sont les gardiennes du désordre. Ils ont généralement une vision dans le noir, une anatomie dénuée de forme et des capacités qui créent des vagues de distorsion."
  },
  {
    "key" : "psyche",
    "name" : "Psychée",
    "description" : "Votre psyché doit être libérée pour utiliser les capacités qui ont le trait psyché et elles se terminent automatiquement lorsque votre psyché libérée s'apaise."
  },
  {
    "key" : "psychic",
    "name" : "Psychiste",
    "description" : "Cela indique des capacités de la classe de psychiste."
  },
  {
    "key" : "thought",
    "name" : "Psychocontrôlé",
    "description" : "Les armes possédant ce trait sont des créatures vivantes avec lesquelles vous pouvez communiquer par télépathie. Lorsque vous maniez cette arme et êtes capable de communiquer avec elle, vous pouvez ignorer tous les autres traits que l’arme possède d'ordinaire. Cela ne s’applique qu'aux autres traits indiqués dans la description de l’arme et non aux traits que l'arme ou ses actions obtiennent par l'utilisation d’autres capacités ou effets. Si vous pouvez communiquer avec cette arme, votre degré de maîtrise avec celle-ci est équivalent à votre maîtrise avec les armes simples."
  },
  {
    "key" : "psychopomp",
    "name" : "Psychopompe",
    "description" : "Il s'agit d'une famille de veilleurs apparus dans le Cimetière pour convoyer les âmes vers les plans Extérieurs. Ils possèdent généralement vision dans le noir, perception de la vie, contact du berger et sont immunisés contre les effets de mort."
  },
  {
    "key" : "qlippoth",
    "name" : "Qlippoth",
    "description" : "Famille de fiélons issus des Failles extérieures, la plupart des qlippoths sont impies. Leur apparence affecte les esprits des non-qlippoths qui les aperçoivent."
  },
  {
    "key" : "radiation",
    "name" : "Radiation",
    "description" : "Une émission dangereuse, typiquement toxique, provenant généralement de minéraux radioactifs."
  },
  {
    "key" : "rage",
    "name" : "Rage",
    "description" : "Vous devez être enragé pour utiliser les pouvoirs qui possèdent le trait rage et les effets de ceux‑ci prennent automatiquement fin quand vous n'êtes plus enragé."
  },
  {
    "key" : "rakshasa",
    "name" : "Rakshasa",
    "description" : "Les rakshasas sont des esprits divins qui incarnent la profanation. Ils peuvent généralement changer de forme et ont une faiblesse contre le saint."
  },
  {
    "key" : "tethered",
    "name" : "Rappel",
    "description" : "Cette arme est attachée à une longueur de corde ou à une chaîne qui vous permet de la récupérer lorsqu'elle a quitté votre main. Si vous disposez d'une main libre (y compris si vous venez juste de lancer une arme reliée à 2 mains et disposez d'une main qui ne tient rien d'autre que ce qui relie à l'arme), vous pouvez utiliser une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> pour la reprendre en main après l'avoir jetée pour faire une attaque à distance ou après avoir été désarmé (à moins qu'elle ne soit tenue par une autre créature)."
  },
  {
    "key" : "rare",
    "name" : "Rare",
    "description" : "Cette rareté signifie qu'un élément de règle est très difficile à trouver dans le monde de jeu. Un don, un sort, un objet ou quelque chose de rare n'est accessible aux joueurs que si le MJ décide de l'inclure dans le jeu, typiquement au travers d'une découverte durant la partie. Comme le nom l'indique, ces créatures sont rares. Elles ne peuvent généralement pas être convoquées. Le DD des tests permettant de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '1OagaWtBpVXExToo', 'param__object__label': this.textContent})\">Se souvenir</div> d'informations sur cette créature est augmenté de 5."
  },
  {
    "key" : "ratajin",
    "name" : "Ratajin",
    "description" : ""
  },
  {
    "key" : "raxilite",
    "name" : "Raxilite",
    "description" : "A creature with this trait is a member of the raxilite ancestry. They are tiny, gentle, sapient plants who use biotechnological grafts called LFAN. An ability with this trait can be used or selected only by raxilites."
  },
  {
    "key" : "reload",
    "name" : "Rechargement",
    "description" : "Si toutes les armes nécessitent un certain temps pour être mises en position, de nombreuses armes à distance doivent en outre être chargées et rechargées. Cette entrée indique le nombre d'actions <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> nécessaires pour recharger de telles armes. Il peut être indiqué 0 si sortir des munitions et tirer avec l'arme font partie de la même action. Si une arme nécessite 2 actions ou plus pour la recharger, le MJ détermine si elles doivent être exécutées ensemble en tant qu'activité ou si vous pouvez dépenser certaines de ces actions lors d'un tour et le reste durant votre prochain tour. Un objet ayant une entrée « – » doit être sorti avant de pouvoir être lancé, ce qui nécessite généralement une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div>, tout comme le fait de sortir n'importe quelle autre arme. Recharger une arme à distance et sortir une arme de jet nécessite d'avoir une main libre. Changer votre prise pour libérer une main, puis placer vos mains pour la prise nécessaire afin de manier l'arme, tout cela est inclus dans les actions que vous effectuez pour recharger une arme."
  },
  {
    "key" : "reload0",
    "name" : "Rechargement 0",
    "description" : ""
  },
  {
    "key" : "reload1",
    "name" : "Rechargement 1",
    "description" : ""
  },
  {
    "key" : "reload1min",
    "name" : "Rechargement 1 min",
    "description" : ""
  },
  {
    "key" : "reload2",
    "name" : "Rechargement 2",
    "description" : ""
  },
  {
    "key" : "kickback",
    "name" : "Recul",
    "description" : "Une arme dotée du trait recul est très puissante et difficile à manier. Une arme dotée du trait recul inflige 1 dégât supplémentaire sur toutes les attaques. Tirer avec une telle arme inflige une pénalité de circonstances de -2 au jet d'attaque bien que les personnages ayant un modificateur de Force supérieur ou égal à +2 ignorent la pénalité. Fixer une arme à recul à des stabilisateurs peut peut réduire ou annuler cette pénalité."
  },
  {
    "key" : "recovery",
    "name" : "Récupération",
    "description" : "Les armes de récupération sont des armes de jet conçues pour revenir au lanceur lorsqu'elles manquent leur cible. Lorsque vous faites une <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> ratée avec cette arme, elle revient dans votre main une fois la <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappe</div> terminée, ce qui vous permet de réessayer. Si vos mains sont pleines lorsque l'arme revient, elle tombe au sol dans votre espace."
  },
  {
    "key" : "reflection",
    "name" : "Reflet",
    "description" : "Une créature dotée de ce trait possède l'héritage polyvalent reflet. Les reflets sont des êtres qui sont des copies de personnes vivantes, que ce soit par clonage, duplication planaire ou tout autre mécanisme. Une capacité dotée de ce trait ne peut être utilisée ou sélectionnée que par des reflets."
  },
  {
    "key" : "reincarnated",
    "name" : "Réincarné",
    "description" : "Ce don d'ascendance est disponible pour tout personnage qui a été réincarné au moins une fois, soit dans le cadre de leur histoire soit à cause d'une réincarnation qui a eu lieu pendant le jeu."
  },
  {
    "key" : "relic",
    "name" : "Relique",
    "description" : "Un objet doté du trait relique voit sa puissance augmenter avec celle de son porteur."
  },
  {
    "key" : "bulwark",
    "name" : "Rempart",
    "description" : "L'armure vous couvre si bien qu'elle offre des avantages contre certains effets infligeant des dégâts. Vous ajoutez un bonus de +3 aux jets de Réflexes pour éviter un effet infligeant des dégâts, tel que boule de feu, au lieu de votre modificateur de Dextérité."
  },
  {
    "key" : "harnessed",
    "name" : "Renfort",
    "description" : "Ce bouclier comporte un renfort ou une ouverture spécifique conçue pour accueillir les armes de joute.."
  },
  {
    "key" : "aftermath",
    "name" : "Répercussion",
    "description" : "Ce trait décrit les dons qui représentent des capacités spéciales obtenues après avoir été exposé à l'étrange et au mortel."
  },
  {
    "key" : "repeating",
    "name" : "Répétition",
    "description" : "Ces armes ne peuvent pas être chargées avec des carreaux ou des balles individuelles comme les autres arbalètes et armes à feu. Au lieu de cela, elles nécessitent un chargeur de munitions particulières à charger dans un emplacement spécifique. Une fois le chargeur en place, les munitions sont automatiquement chargées chaque fois que l'arme est armée pour tirer, ce qui réduit le temps de rechargement à la valeur indiquée dans l'entrée rechargement (généralement 0). Lorsque les munitions sont épuisées, un nouveau chargeur doit être chargé, ce qui nécessite une main libre et 3 actions <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> (pour retirer l'ancien chargeur, récupérer le nouveau chargeur et mettre le nouveau chargeur en place). Ces actions ne doivent pas nécessairement être consécutives."
  },
  {
    "key" : "resilient1",
    "name" : "résilience +1",
    "description" : ""
  },
  {
    "key" : "resilient2",
    "name" : "résilience +2",
    "description" : ""
  },
  {
    "key" : "resilient3",
    "name" : "résilience +3",
    "description" : ""
  },
  {
    "key" : "resonant",
    "name" : "Résonant",
    "description" : "Cette arme canalise l'énergie des dégâts. Vous obtenez l'action gratuite <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'BKnN9la3WNrRgZ6n', 'param__object__label': this.textContent})\">Conduire l'énergie</div> lorsque vous maniez une arme résonnante."
  },
  {
    "key" : "retractable",
    "name" : "Rétractable",
    "description" : "Ce bouclier peut se replier pour adopter une forme plus petite attachée à un brassard, un gantelet, un gant ou un bijou pour faciliter le voyage et libérer les mains. Vous pouvez utiliser une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> pour déployer ou rétracter le bouclier. Vous ne pouvez pas <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'xjGwis0uaC2305pm', 'param__object__label': this.textContent})\">Lever un bouclier</div> si le bouclier est rétracté. tant que le bouclier est déployé, il dispose du trait compact."
  },
  {
    "key" : "entrenchranged",
    "name" : "Retranchement à distance",
    "description" : ""
  },
  {
    "key" : "entrenchmelee",
    "name" : "Retranchement au corps-à-corps",
    "description" : ""
  },
  {
    "key" : "dream",
    "name" : "Rêve",
    "description" : "Les créatures natives de la Dimension des rêves peuvent posséder une variété de capacités, bien que celles associées au Royaume cauchemardesque de Leng soient presque toujours impies et immunisés contre les températures glaciales de ce royaume."
  },
  {
    "key" : "revelation",
    "name" : "Révélation",
    "description" : "Les effets dotés de ce trait permettent de voir les choses telles qu'elles sont réellement"
  },
  {
    "key" : "robot",
    "name" : "Robot",
    "description" : ""
  },
  {
    "key" : "ranger",
    "name" : "Rôdeur",
    "description" : "Ce trait caractérise les pouvoirs liés à la classe Rôdeur."
  },
  {
    "key" : "rogue",
    "name" : "Roublard",
    "description" : "Ce trait caractérise les capacités liées à la classe de roublard."
  },
  {
    "key" : "kingdom",
    "name" : "Royaume",
    "description" : ""
  },
  {
    "key" : "ryphorian",
    "name" : "Ryphorian",
    "description" : "A creature with this trait is a member of the ryphorian ancestry. They are trimorphic elf-like humanoids with exceptional hearing whose appearance changes with the seasons. An ability with this trait can be used or selected only by ryphorians."
  },
  {
    "key" : "wornbackpack",
    "name" : "Sac à dos porté",
    "description" : ""
  },
  {
    "key" : "saggorak",
    "name" : "Saggorak",
    "description" : "Les forgerons nains antiques de Saggorak ont conçu une série de runes singulièrement puissantes. Seul quelqu'un disposant d'une maîtrise légendaire en Artisanat ou un artisan nain s'y connaissant originaire de la ville de Kovlar peut appliquer, transférer ou retirer une rune avec le trait Saggorak. Compte tenu de leur puissance considérable, toutes les runes de Saggorak prennent deux emplacements de runes et elles ne peuvent en conséquence qu'être placées sur des armures et des armes ayant au moins une rune de puissance de +2."
  },
  {
    "key" : "sahkil",
    "name" : "Sahkil",
    "description" : "Les sahkils sont des fiélons qui se réjouissent de répandre la peur et le malaise parmi les créatures mortelles. Ils ont généralement une vision dans le noir, une immunité contre la peur et une faiblesse au bien."
  },
  {
    "key" : "bleed",
    "name" : "Saignement",
    "description" : ""
  },
  {
    "key" : "holy",
    "name" : "Saint",
    "description" : "Les effets avec le trait saint sont liés à de puissantes forces magiques de bienveillance et de vertu. Ils ont souvent des effets plus puissants sur les créatures impies. Les créatures avec ce trait sont fortement dévoués à des causes saintes et présentent souvent une faiblesse contre ce qui est impie. Si une créature ayant une faiblesse contre ce qui est saint utilise un objet ou un effet saint, elle subit des dégâts liés à sa faiblesse."
  },
  {
    "key" : "grapple",
    "name" : "Saisir",
    "description" : "Vous pouvez utiliser cette arme pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'PMbdMWc2QroouFGD', 'param__object__label': this.textContent})\">Saisir</div> avec la compétence Athlétisme même si vous n'avez pas de main libre. Ce trait utilise l'allonge de l'arme (si elle est différente de la vôtre) et ajoute le bonus d'objet de l'arme aux jets d'attaque en tant que bonus d'objet au test d'Athlétisme. Si vous obtenez un échec critique à un test pour <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'PMbdMWc2QroouFGD', 'param__object__label': this.textContent})\">Saisir</div> avec l'arme, vous pouvez lâcher cette dernière pour subir les effets d'un échec au lieu de ceux d'un échec critique."
  },
  {
    "key" : "samsaran",
    "name" : "Samsaran",
    "description" : "Personnes à la peau bleutée originaires de Zi Ha, qui se réincarnent à la mort et se souviennent des parcelles de leur vie passée."
  },
  {
    "key" : "sanctified",
    "name" : "Sanctifié",
    "description" : "Si vous êtes saint ou impie, vos actions sanctifiées et vos sorts obtiennent le même trait."
  },
  {
    "key" : "wornsandles",
    "name" : "Sandales portées",
    "description" : ""
  },
  {
    "key" : "dragonblood",
    "name" : "Sang-dragon",
    "description" : "Une créature avec ce trait possède l'héritage polyvalent dragonblood. Ces créatures sont nées d'une lignée draconique et présentent souvent des aspects draconiques."
  },
  {
    "key" : "sarangay",
    "name" : "Sarangay",
    "description" : ""
  },
  {
    "key" : "sarcesian",
    "name" : "Sarcésien",
    "description" : ""
  },
  {
    "key" : "minion",
    "name" : "Sbire",
    "description" : "Les sbires sont des créatures qui servent directement une autre créature. En combat, votre sbire agit à votre tour, une fois par tour, lorsque vous dépensez une action pour lui donner des ordres. Pour un compagnon animal, vous <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'q9nbyIF0PEBqMtYe', 'param__object__label': this.textContent})\">Dirigez un animal</div>. Pour un sbire issu d'un effet de sort ou d'un objet magique comme un sbire convoqué, vous Maintenez l'effet. Sauf indication contraire, vous donnez un ordre verbal par une action unique dotée des traits audible et concentration. En l'absence d'ordre, les sbires n'entreprennent aucune action, sauf pour se défendre ou échapper à un danger évident. S'ils sont livrés à eux-mêmes assez longtemps, généralement 1 minute, les sbires dénués d'intelligence n'agissent pas, les animaux suivent leurs instincts et les sbires intelligents agissent à leur guise. Vous pouvez disposer de quatre sbires au maximum sous votre contrôle.\n\nUn sbire ne peut pas contrôler d'autres créatures. Un sbire ne dispose que de 2 actions et 0 réaction par tour, bien que certains états (tels que Ralenti ou Accéléré) ou des capacités puissent leur accorder une réaction qu'ils pourront utiliser. Les altérations des actions d'un sbire se produisent lorsqu'ils obtiennent leurs actions du round."
  },
  {
    "key" : "scrying",
    "name" : "Scrutation",
    "description" : "Un effet de scrutation vous permet de voir, d'entendre, ou d'obtenir une information sensorielle à distance à l'aide d'un capteur ou d'un autre dispositif remplaçant vos propres yeux et oreilles."
  },
  {
    "key" : "secret",
    "name" : "Secret",
    "description" : "Le MJ fait secrètement le test correspondant à ce pouvoir."
  },
  {
    "key" : "zone",
    "name" : "Secteur",
    "description" : "Ces actions ajoutent un effet supplémentaire à votre champ quantique. Vous ne pouvez appliquer les effets d'une zone uniquement à un champ quantique qui n'a pas déjà un effet de zone."
  },
  {
    "key" : "sedacthy",
    "name" : "Sedacthy",
    "description" : "Ces humanoïdes océaniques communiquent avec la vie marine et qui possèdent généralement vision dans le noir et une perception des ondes."
  },
  {
    "key" : "wornsaddle",
    "name" : "Selle portée",
    "description" : ""
  },
  {
    "key" : "oath",
    "name" : "Serment",
    "description" : "un serment ajoute un principe à votre code. Vous ne pouvez avoir normalement qu'un seul don avec ce trait."
  },
  {
    "key" : "serum",
    "name" : "Sérum",
    "description" : "Il s'agit de sérums pharmaceutiques. Ils sont technologiques, voire hybrides dans certains cas, mais ils peuvent être fabriqués à l'aide d'un laboratoire et ne contiennent pas de magie significative. Vous pouvez activer un sérum avec une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> en le buvant ou en le donnant à boire à une autre créature. Vous ne pouvez donner à boire un sérum qu'à une créature dans votre allonge et consentante ou si impuissante qu'elle ne peut pas résister. Vous n'avez habituellement besoin que d'un seul appendice pour activer un sérum."
  },
  {
    "key" : "seugathi",
    "name" : "Seugathi",
    "description" : ""
  },
  {
    "key" : "shabti",
    "name" : "Shabti",
    "description" : "Un shabti est un humanoïde dont le but premier était de faire face au jugement des péchés d'une créature vivante après sa mort."
  },
  {
    "key" : "shirren",
    "name" : "Shirren",
    "description" : ""
  },
  {
    "key" : "shisk",
    "name" : "Shisk",
    "description" : "Les humanoïdes secrets couverts d'un plumage osseux qui réside sous terre."
  },
  {
    "key" : "shobhad",
    "name" : "Shobhad",
    "description" : ""
  },
  {
    "key" : "shoony",
    "name" : "Shouni",
    "description" : "Une créature de ce type est un membre de l'ascendance shouni."
  },
  {
    "key" : "siktempora",
    "name" : "Siktempore",
    "description" : ""
  },
  {
    "key" : "skelm",
    "name" : "Skelm",
    "description" : "Ces créatures sont des misanthropes monstrueux et colériques qui cherchent à contrôler les autres par la colère et la méchanceté."
  },
  {
    "key" : "skittermander",
    "name" : "Skittermander",
    "description" : ""
  },
  {
    "key" : "skulk",
    "name" : "Skulk",
    "description" : "Les skulks sont une famille d'humanoïdes dont la peau peut changer la couleur pour les rendre plus discrets."
  },
  {
    "key" : "social",
    "name" : "Social",
    "description" : "Les actions et capacités avec le trait social ne peuvent être utilisées que lorsqu'un justicier est sous son identité sociale."
  },
  {
    "key" : "solarian",
    "name" : "Solarien",
    "description" : ""
  },
  {
    "key" : "soldier",
    "name" : "Soldat",
    "description" : ""
  },
  {
    "key" : "sleep",
    "name" : "Sommeil",
    "description" : "Cet effet peut plonger une créature dans le sommeil ou dans un état somnolent."
  },
  {
    "key" : "sonic",
    "name" : "Son",
    "description" : "Les effets dotés du trait son fonctionne seulement s'ils peuvent produire un son et ils se trouvent ainsi inopérants dans une zone de silence ou dans le vide. Il s'agit d'un fonctionnement différent de celui d'un sort audible, qui est seulement efficace contre une cible capable de l'entendre. Un effet de son peut infliger des dégâts de son."
  },
  {
    "key" : "flourish",
    "name" : "Sophistication",
    "description" : "Les actions avec le trait sophistication sont des techniques spéciales qui nécessitent trop d'effort pour que vous puissiez les accomplir fréquemment. Vous ne pouvez utiliser qu'une seule action avec le trait sophistication par round."
  },
  {
    "key" : "witch",
    "name" : "Sorcier",
    "description" : "Cela indique les capacités de la classe de sorcier."
  },
  {
    "key" : "bottledbreath",
    "name" : "Souffle en bouteille",
    "description" : "Les souffles en bouteille sont des bouteilles enchantées de nuages et de brume, développées pour la première fois par les habitants du Plan de l'Air. Vous pouvez activer un objet doté du trait souffle en bouteille en l'inhalant ou en le faisant inhaler par une autre créature."
  },
  {
    "key" : "flexible",
    "name" : "Souple",
    "description" : "L'armure est suffisamment souple pour ne pas gêner la plupart des actions. Vous n'appliquez pas sa pénalité aux tests d'Acrobaties ou d'Athlétisme."
  },
  {
    "key" : "spectra",
    "name" : "Spectra",
    "description" : ""
  },
  {
    "key" : "wraithvine",
    "name" : "Spectreliane",
    "description" : ""
  },
  {
    "key" : "spirit",
    "name" : "Spirituel",
    "description" : "Les effets dotés de ce trait peuvent affecter les créatures dotées d'une essence spirituelle et pourraient infliger des dégâts spirituels. Une créature dotée de ce trait est définie par son essence spirituelle. Souvent, les créatures spirituelles n'ont pas de forme matérielle."
  },
  {
    "key" : "spriggan",
    "name" : "Spriggan",
    "description" : "Apparentés aux gnomes, les spriggans ont tendance à être maléfiques et leur taille peut s'accroître pour ressembler à des géants."
  },
  {
    "key" : "sprite",
    "name" : "Sprite",
    "description" : "Une famille de fées ailées minuscules avec un lien fort avec la magie primordiale."
  },
  {
    "key" : "skeleton",
    "name" : "Squelette",
    "description" : "Ce mort-vivant est créé en animant le squelette d'une créature morte avec de l'énergie du vide. Une capacité avec ce trait ne peut être utilisée ou sélectionnée que par les squelettes."
  },
  {
    "key" : "stheno",
    "name" : "Stheno",
    "description" : "Les sthénos sont des humanoïdes reliés aux méduses avec des serpents en guise de cheveux."
  },
  {
    "key" : "strix",
    "name" : "Strix",
    "description" : "Ce sont des humanoïdes ailés dont la plupart réside au Chéliax et aux alentours."
  },
  {
    "key" : "structure",
    "name" : "Structure",
    "description" : "Un sort, une activation d'objet ou une capacité avec le trait structure créé un bâtiment magique ou une autre structure. L'objet doit être activé sur une portion de terrain libre de toute autre structure. La structure s'adapte au terrain naturel, en adoptant les conditions structurelles permettant d'être édifiée sur ce terrain. La structure ajuste sa forme autour de petits éléments comme des mares ou des excroissances rocheuses, mais elle ne peut être créée sur l'eau ou d'autres surfaces non solides. Si elle est activée sur de la neige, du sable ou d'autres surfaces meubles avec une surface solide en dessous, les fondations de la structure (le cas échéant) atteignent la surface solide. Si la structure est sur une surface solide mais instable, telle qu'un marais ou une zone soumise à des tremblements de terre, faites un chaque jour. En cas d'échec, la structure commence à s'enfoncer ou à s'effondrer.\n\nLa structure ne blesse pas les créatures situées dans la zone lorsqu'elle apparaît et elle ne peut pas être créée au sein d'une foule ou d'une zone densément peuplée. Toute créature prise par inadvertance à l'intérieur de la structure lorsque l'objet est activé se retrouve saine et sauve à l'intérieur de la structure achevée et peut toujours trouver un moyen évident de s'en échapper. Une créature à l'intérieur de la structure quand l'effet se termine n'est pas blessée et se retrouve sur le sol, sans subir de dégât, si elle se trouvait dans l'un des étages supérieur de la structure."
  },
  {
    "key" : "subtle",
    "name" : "Subtil",
    "description" : "Un sort avec le trait subtil peut être lancé sans incantation et ne possède pas de manifestations évidentes."
  },
  {
    "key" : "suli",
    "name" : "Suli",
    "description" : "Les sulis sont des descendants planaires issus des janns."
  },
  {
    "key" : "surki",
    "name" : "Surki",
    "description" : "Les surkis sont des ascendances insectoïdes souterrainnes qui absorbent la magie ambiante et développent des adaptations uniques."
  },
  {
    "key" : "sylph",
    "name" : "Sylphe",
    "description" : "Un type de descendant de génie issu d'un être du Plan de l'Air."
  },
  {
    "key" : "halcyon",
    "name" : "Syncrétique",
    "description" : ""
  },
  {
    "key" : "tactic",
    "name" : "Tactique",
    "description" : "Les tactiques sont des capacités spéciales qui impliquent que vous signaliez à vos alliés qu'ils doivent effectuer des manœuvres prédéterminées. Pour utiliser une capacité tactique, vous devez avoir un ou plusieurs alliés consentants à qui vous les avez préalablement enseignées au cours de vos préparatifs quotidiens, appelés membres de l'escouade. Les membres de votre escouade doivent également être en mesure de percevoir votre signal, soit lorsque vous le prononcez en criant (dans ce cas, l'action tactique gagne le trait audible), soit en faisant un signe physique, généralement en agitant votre bannière (dans ce cas, elle acquiert le trait visuel). Bien que vous puissiez utiliser plusieurs actions tactiques lors d'un round, un personnage ne peut pas répondre à plus d'une tactique par round, quelle qu'en soit la source. Vous ne pouvez pas <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'dLgAMt3TbkmLkUqE', 'param__object__label': this.textContent})\">Préparer</div> une tactique. Les tactiques octroient souvent des actions ou des capacités qui peuvent être utilisées comme des actions gratuites. Elles peuvent être utilisées en dehors du tour du membre de l'escouade exactement comme des réactions."
  },
  {
    "key" : "talisman",
    "name" : "Talisman",
    "description" : "Un talisman est un petit objet fixé sur une armure, un bouclier ou une arme (appelé l'objet support). Vous devez manier ou porter l'objet pour activer le talisman fixé dessus. Une fois activé, un talisman se consume de manière permanente."
  },
  {
    "key" : "talos",
    "name" : "Talos",
    "description" : "Les taloses sont des descendants planaires issus des zuhras."
  },
  {
    "key" : "talphi",
    "name" : "Talphi",
    "description" : "A creature with this trait is a member of the talphi ancestry. They are small, mole-like humanoids known for their exceptional digging skills and use of glowing paints and dyes. An ability with this trait can be used or selected only by talphis."
  },
  {
    "key" : "tandem",
    "name" : "Tandem",
    "description" : "Les actions disposant de ce trait impliquent que vous et votre eidolon agissiez de concert. Vous ne pouvez pas utiliser une action ayant le trait tandem si vous ou votre eidolon ne pouvez pas agir, si vous n'avez pas Manifesté votre eidolon ou si vous avez manifesté votre eidolon d'une manière telle qu'il n'est pas une entité séparée (comme avec le don Fusion dans l'eidolon). Les actions ayant le trait tandem vous permettent souvent à vous comme à votre eidolon de réaliser des actions séparées, mais ces actions doivent être réalisées séparément par vous et votre eidolon. Vous ne pouvez pas utiliser une action ayant le trait tandem pour réaliser une autre action ayant le trait tandem."
  },
  {
    "key" : "tane",
    "name" : "Tane",
    "description" : "Les tanes sont de puissantes créatures créées il y a bien longtemps par les Ainés du Premier Monde. Tous les tanes considèrent n'importe quel plan sur lequel ils se trouvent comme leur plan d'origine."
  },
  {
    "key" : "tanggal",
    "name" : "tanggal",
    "description" : "Cette famille d'aberrations cannibales se compose de diverses créatures en forme d'humanoïde qui peuvent séparer leur corps en deux morceaux pendant la chasse."
  },
  {
    "key" : "tanuki",
    "name" : "Tanuki",
    "description" : ""
  },
  {
    "key" : "tattoo",
    "name" : "Tatouage",
    "description" : "Un tatouage est un type d'objet qui est dessiné ou gravé sur la peau d'une creature et qui prend habituellement la forme d'images ou de symboles."
  },
  {
    "key" : "tattooedonthebody",
    "name" : "Tatoué sur le corps",
    "description" : ""
  },
  {
    "key" : "tea",
    "name" : "Tea",
    "description" : "Le thé magique est un type de potion. Il s'active lorsque vous le buvez, ce qui l'utilise. Le thé magique possède les traits potion et thé. Lorsque vous fabriquez une dose de thé magique, les matières premières que vous fournissez se présentent sous la forme de feuilles de thé inhabituelles et coûteuses. Le processus de fabrication du thé magique comprend l'infusion des feuilles avec des réactifs magiques, la purification de l'eau et l'infusion du thé dans l'eau, ce qui permet d'obtenir une potion au goût particulièrement délicieux. Vous pouvez activer le thé magique par une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> lorsque vous le buvez ou le donnez à une autre créature, comme s'il s'agissait d'une potion. Vous pouvez également activer le thé magique en y consacrant une activité de 10 minutes qui nécessite un service à thé de premier ordre (ces outils d'artisan peuvent être partagés par un maximum de quatre personnes qui pratiquent cette activité simultanément) pour préparer le thé, puis le consommer ou l'offrir à quelqu'un au cours d'une courte cérémonie du thé, après quoi les effets du thé magique se manifestent ; l'activation du thé magique de cette manière renforce ses effets, comme le détaille l'entrée Cérémonie du thé. Une fois que vous avez bu une dose de thé magique, vous êtes temporairement immunisé à ce type de thé magique durant 24 heures."
  },
  {
    "key" : "tech",
    "name" : "Techno",
    "description" : "Equipment with the tech trait rely on electricity and may gain the glitching condition. Some creatures and hazards also have the tech trait, such as artificial intelligence, robots, and turrets.\n\nArmor with the tech trait incorporate electronics, computer systems, integrated power sources, and a comm unit.\n\nShields with the tech trait incorporate electronics, computer systems, and integrated power sources.\n\nWeapons with the tech trait incorporate electronics, computer systems, and power sources. Usually the weapons rely on integrated power sources (such as melee weapons that don't have the powered trait), while others drain batteries with each attack.\n\nCybernetic augmentations are technological, not magical, though they aren't subject to any effect or attack that targets technology unless it specifies that it affects cybernetics."
  },
  {
    "key" : "technological",
    "name" : "Technologique",
    "description" : ""
  },
  {
    "key" : "telepathy",
    "name" : "Télépathie",
    "description" : "Une créature disposant de la télépathie peut communiquer mentalement avec les créatures. Cela ne lui donne aucun aspect spécifique à leurs pensées et ne permet pas de communiquer davantage d'information qu'un discours ordinaire."
  },
  {
    "key" : "teleportation",
    "name" : "Téléportation",
    "description" : "Les effets de téléportations vous permettent de vous déplacer instantanément d'un point donné à un autre. La téléportation ne déclenche généralement pas de réactions causées par les déplacements."
  },
  {
    "key" : "time",
    "name" : "Temps",
    "description" : "Les créatures du temps sont originaires de la Dimension du temps. Elles ne vieillissent pas et bien que certaines pourraient être poussées par des appétits surnaturels, elles n'ont pas besoin de manger ou de boire pour survivre. Elles peuvent survivre aux effets environnementaux basique au sein de la Dimension du temps."
  },
  {
    "key" : "darkness",
    "name" : "Ténèbres",
    "description" : "Les effets de ténèbres éteignent les lumières non magiques d'une zone et peuvent contrer des effets de lumière magique moins puissants qu'eux. Vous devez généralement cibler une magie de lumière avec votre magie de ténèbres afin de la contrer, mais certains sorts de ténèbres tentent automatiquement de contrer la lumière."
  },
  {
    "key" : "tengu",
    "name" : "Tengu",
    "description" : "Une créature avec ce trait possède l'ascendance tengue. Les tengus sont des humanoïdes qui ressemblent à des corbeaux. Une capacité avec ce trait peut être utilisée ou choisie seulement par les tengus. Un objet avec ce trait est créé et utilisé par les tengus."
  },
  {
    "key" : "heldonehand",
    "name" : "Tenu à 1 main",
    "description" : ""
  },
  {
    "key" : "heldonehandfreestanding",
    "name" : "Tenu à 1 main ou tenant seul",
    "description" : ""
  },
  {
    "key" : "heldonetwohands",
    "name" : "Tenu à 1 ou 2 mains",
    "description" : ""
  },
  {
    "key" : "heldtwohands",
    "name" : "Tenu à 2 mains",
    "description" : ""
  },
  {
    "key" : "heldinonehandhungonacordorattachedtoclothing",
    "name" : "Tenue dans une main, pendue à une corde ou attachée à un vêtement",
    "description" : ""
  },
  {
    "key" : "earth",
    "name" : "Terre",
    "description" : "Les effets dotés du trait terre permettent de manipuler ou de créer de la terre. Ceux qui permettent de manipuler de la terre n'ont aucun effet dans une zone dépourvue de terre. Les créatures dotées de ce trait sont essentiellement constituées de terre ou possèdent une connexion avec la terre magique."
  },
  {
    "key" : "fear",
    "name" : "Terreur",
    "description" : "Les effets de terreur suscitent cette émotion. Les effets qui possèdent ce trait possèdent toujours les traits mental et émotion."
  },
  {
    "key" : "thaumaturge",
    "name" : "Thaumaturge",
    "description" : "Ceci indique des capacités de la classe de thaumaturge."
  },
  {
    "key" : "spellshot",
    "name" : "Tir de sort",
    "description" : ""
  },
  {
    "key" : "areacone",
    "name" : "Tir de zone (cône)",
    "description" : ""
  },
  {
    "key" : "areaburst5ft",
    "name" : "Tir de zone (explosion 1,50 m/5 pieds)",
    "description" : ""
  },
  {
    "key" : "areaburst10ft",
    "name" : "Tir de zone (explosion 3 m/10 pieds)",
    "description" : ""
  },
  {
    "key" : "areaburst15ft",
    "name" : "Tir de zone (explosion 4,50 m/15 pieds)",
    "description" : ""
  },
  {
    "key" : "areaburst20ft",
    "name" : "Tir de zone (explosion 6 m/60 pieds)",
    "description" : ""
  },
  {
    "key" : "areaburst25ft",
    "name" : "Tir de zone (explosion 7,50 m/25 pieds)",
    "description" : ""
  },
  {
    "key" : "areaburst30ft",
    "name" : "Tir de zone (explosion 9 m/30 pieds)",
    "description" : ""
  },
  {
    "key" : "arealine",
    "name" : "Tir de zone (ligne)",
    "description" : ""
  },
  {
    "key" : "titan",
    "name" : "Titan",
    "description" : "Les titans sont des créatures gigantesques et primordiales au pouvoir proches des dieux qui chassent les races mortelles."
  },
  {
    "key" : "touched",
    "name" : "Touché",
    "description" : ""
  },
  {
    "key" : "cantrip",
    "name" : "Tour de magie",
    "description" : "Un sort que vous pouvez lancer à volonté et qui est automatiquement intensifié de la moitié de votre niveau arrondi à l'entier supérieur."
  },
  {
    "key" : "backstabber",
    "name" : "Traître",
    "description" : "Lorsque vous touchez une créature Prise au dépourvu, cette arme inflige 1 dégât de précision en plus de ses dégâts normaux. Les dégâts de précision montent à 2 si l'arme est une arme +3."
  },
  {
    "key" : "slashing",
    "name" : "Tranchant",
    "description" : ""
  },
  {
    "key" : "transcendence",
    "name" : "Transcendance",
    "description" : "La transcendance canalise la puissance de l'étincelle divine d'un exalté à travers l'une de ses ikônes pour surpasser le mortel et accomplir un exploit miraculeux. Chaque ikône dispose d'une action avec le trait transcendance et son utilisation est appelée Transcender l'étincelle. Pour utiliser l'action, votre étincelle divine doit être en train de donner de la puissance à cette ikône et vous devez pouvoir utiliser l'ikône (généralement en tenant une ikône d'arme ou en portant une ikône d'ornement). Immédiatement après avoir Transcendé l'étincelle, votre étincelle divine est éjectée violemment de cette ikône, pour venir reposer au sein d'une autre ikône de votre choix. Vous ne pouvez utiliser Transcender l'étincelle qu'une fois par round. Lorsqu'elle provient de votre étincelle divine, une action de transcendance possède le trait divin."
  },
  {
    "key" : "transfer",
    "name" : "Transfert",
    "description" : "Ces actions réduisent les Points de vie de votre réseau de vitalité. Vous devez avoir un montant de Points de vie dans votre réseau de vitalité égal ou supérieur au coût de transfert pour utiliser ces actions. Si vous ne pouvez pas payer le coût, l'action est interrompue."
  },
  {
    "key" : "morph",
    "name" : "Transformation",
    "description" : "Les effets qui altèrent légèrement la forme d'une créature sont dotés du trait Transformation. Les <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'VjxZFuUXrCU94MWR', 'param__object__label': this.textContent})\">Frappes</div> accordées par un effet de transformation sont magiques. Vous pouvez être affecté par plusieurs effets de transformation à la fois, mais si une même partie de corps est transformée à plusieurs reprises, le dernier effet tente de contrer le précédent (comme le font deux effets de métamorphose, comme expliqué dans le descriptif de ce trait). Votre effet de transformation se termine si vous êtes métamorphosé et que l'effet de métamorphose invalide ou supplante celui de transformation. C'est au MJ de décider si des effets de transformation s'utilisent de concert ou non."
  },
  {
    "key" : "carried",
    "name" : "Transporté",
    "description" : ""
  },
  {
    "key" : "grippli",
    "name" : "Tripkee",
    "description" : "Tripkees are a family of froglike humanoids."
  },
  {
    "key" : "troll",
    "name" : "Troll",
    "description" : "Les trolls sont des créatures géantes et brutales et sont bien connus pour se transformer en matériaux inanimés."
  },
  {
    "key" : "troop",
    "name" : "Troupe",
    "description" : "Une troupe est un rassemblement organisé de créatures qui la composent, généralement de taille Petite ou Moyenne, travaillant comme un tout cohérent. Au cours de suffisamment d'attaques et de camarades tombés au combat, la taille de la troupe se réduit. Une troupe possède généralement les capacités défense des troupes et déplacement des troupes et la plupart des troupes possèdent des faiblesses contre les dégâts de zone et les dégâts d'éclaboussure. Comme elles sont composées de plusieurs créatures distinctes, elles ne peuvent pas être invoquées."
  },
  {
    "key" : "trox",
    "name" : "Trox",
    "description" : "A creature with this trait is a member of the trox ancestry. They are large and sturdy arthropodal humanoids with multiple vestigial arms and a fearsome appearance that contrasts their peaceful spirituality. An ability with this trait can be used or selected only by troxes."
  },
  {
    "key" : "unique",
    "name" : "Unique",
    "description" : "Un élément de règle avec ce trait est le seul de son genre. Une créature qui possède cette rareté est la seule de son espèce. Le DD des tests permettant de <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '1OagaWtBpVXExToo', 'param__object__label': this.textContent})\">Se souvenir</div> d'informations sur cette créature est augmenté de 10."
  },
  {
    "key" : "urdefhan",
    "name" : "Urdefhan",
    "description" : "Les urdefhans sont des humanoïdes qui ont conclu des pactes avec des daémons, possèdent une peau transparente et boivent du sang."
  },
  {
    "key" : "urog",
    "name" : "Urog",
    "description" : "A creature with this trait is a member of the urog ancestry. They are exacting, semiconductive, silicon-based telepathic beasts who seek perfection through learning and understanding. An ability with this trait can be used or selected only by urogs."
  },
  {
    "key" : "vampire",
    "name" : "Vampire",
    "description" : "Morts-vivants assoiffés de sang, les vampires sont notoirement polyvalents et difficiles à détruire."
  },
  {
    "key" : "vanara",
    "name" : "Vanara",
    "description" : "Une ascendance curieuse avec des traits de primates et des queues préhensiles."
  },
  {
    "key" : "steam",
    "name" : "Vapeur",
    "description" : "Les objets dotés de ce trait sont alimentés par des moteurs qui font bouillir de l'eau pour produire de la vapeur et déplacer leurs composants."
  },
  {
    "key" : "ooze",
    "name" : "Vase",
    "description" : "Les vases sont des créatures avec une anatomie simple. Elles ont tendance à avoir de faibles modificateurs d'attributs mentaux et une immunité aux effets mentaux et aux dégâts de précision."
  },
  {
    "key" : "vehicular",
    "name" : "Véhiculaire",
    "description" : "Une arme véhiculaire est attachée à un véhicule ou portée par une monture et ne peut généralement être maniée que par le conducteur du véhicule ou le cavalier principal de la monture. Le conducteur ou le cavalier peut contrôler une arme véhiculaire avec les mêmes mains qu'il utilise pour diriger le véhicule ou guider la monture. Une arme véhiculaire peut être Désarmée en faisant tomber les commandes (généralement des rênes pour une monture ou un dispositif de direction pour un véhicule) des mains de celui qui la manie."
  },
  {
    "key" : "monitor",
    "name" : "Veilleur",
    "description" : "Les créatures qui proviennent ou présentent un lien fort avec Axis, le Cimetière ou le Maelström sont appelés des veilleurs. Les veilleurs peuvent survivre aux effets environnementaux de base des plans de la Sphère extérieure."
  },
  {
    "key" : "velstrac",
    "name" : "Velstrac",
    "description" : "Une famille de fiélons du Plan des ombres qui sont associés à la douleur et à l'agonie. Tous les velstracs possèdent une forme de regard perturbant."
  },
  {
    "key" : "venomous",
    "name" : "Venimeux",
    "description" : "Ces armes injectent du poison à chaque coup. Lorsque vous touchez une créature avec cette arme, elle inflige 1 dégât de poison persistant supplémentaire. Cela passe à 2 points de dégâts de poison persistants si l'arme a une rune de frappe supérieure."
  },
  {
    "key" : "vesk",
    "name" : "Vesk",
    "description" : ""
  },
  {
    "key" : "wornclothing",
    "name" : "Vêtement porté",
    "description" : ""
  },
  {
    "key" : "void",
    "name" : "Vide",
    "description" : "Les effets dotés de ce trait soignent les morts-vivants grâce à l'énergie du vide, infligent des dégâts de vide aux créatures vivantes ou manipulent l'énergie du vide."
  },
  {
    "key" : "wyrwood",
    "name" : "Virebois",
    "description" : "Un virebois est une petite créature artificielle vivante et consciente fabriquée en bois et alimentée par une pierre d'éternité ou une pierre magique similaire."
  },
  {
    "key" : "virtual",
    "name" : "Virtuel",
    "description" : "Les objets disposant du trait virtuel sont des programmes qui doivent être installés sur d'autres ordinateurs comme des communicateurs. Il est nécessaire de posséder le don Programmeur pour les fabriquer."
  },
  {
    "key" : "virulent",
    "name" : "Virulent",
    "description" : "Il est plus difficile de se débarrasser des afflictions qui possèdent le trait virulent. Vous devez réussir deux jets de sauvegarde consécutifs afin de réduire le stade d'une affliction virulente de 1. Un succès critique réduit seulement le stade d'une affliction virulente de 1 au lieu de 2."
  },
  {
    "key" : "fatalaim",
    "name" : "Visée fatale",
    "description" : "Il est possible de tenir la crosse de cette arme sous un bras pour pouvoir tirer d'une seule main tant que l'autre main ne tient pas une arme, un bouclier ou quoi que ce soit qui nécessite de se déplacer et d'être positionné, pour vous assurer que l'arme ne va pas glisser de sous votre bras. Quoi qu'il en soit, si vous utilisez les deux mains, l'arme peut effectuer des attaques fatales. Lorsque vous maniez l'arme à deux mains, elle obtient le trait fatal avec le dé de dégâts indiqué. <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '3f5DMFu8fPiqHpRg', 'param__object__label': this.textContent})\">Maintenir</div> l'arme sous le bras de manière suffisamment stable pour tirer est nettement plus compliqué que de simplement relâcher une main de l'arme, de sorte que le passage d'une prise à l'autre nécessite une action <div class=\"gs-link-information\" onclick=\"CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': 'pvQ5rY2zrtPI614F', 'param__object__label': this.textContent})\">Interagir</div> à part entière et non simplement de la relâcher ou de le faire au cours d'un rechargement."
  },
  {
    "key" : "fatalaimd10",
    "name" : "Visée fatale d10",
    "description" : ""
  },
  {
    "key" : "fatalaimd12",
    "name" : "Visée fatale d12",
    "description" : ""
  },
  {
    "key" : "vishkanya",
    "name" : "Vishkanya",
    "description" : "Une ascendance avec des traits de serpent et un puissant venin."
  },
  {
    "key" : "visual",
    "name" : "Visuel",
    "description" : "Un effet visuel affecte seulement les créatures qui peuvent le voir. Il ne s'applique qu'aux éléments visibles de l'effet, qui sont déterminés par le MJ."
  },
  {
    "key" : "vitality",
    "name" : "Vitalité",
    "description" : "Les effets dotés de ce trait soignent les créatures vivantes avec l'énergie de la Forge de la création, infligent des dégâts d'énergie vitale aux morts-vivants ou manipulent l'énergie vitale."
  },
  {
    "key" : "vlaka",
    "name" : "Vlaka",
    "description" : ""
  },
  {
    "key" : "volley",
    "name" : "Volée",
    "description" : "Cette arme à distance est moins efficace à courte distance. Vos attaques contre des cibles situées à une distance incluse dans la portée indiquée subissent une pénalité de -2."
  },
  {
    "key" : "volley20",
    "name" : "Volée 20 ft (6m)",
    "description" : ""
  },
  {
    "key" : "volley30",
    "name" : "Volée 30 ft (9m)",
    "description" : ""
  },
  {
    "key" : "volley50",
    "name" : "Volée 50 ft (15m)",
    "description" : ""
  },
  {
    "key" : "volley60",
    "name" : "Volée 60 ft (18m)",
    "description" : ""
  },
  {
    "key" : "hefty2",
    "name" : "Volumineux 2",
    "description" : ""
  },
  {
    "key" : "wayang",
    "name" : "Wayang",
    "description" : "Personnes de petite taille originaires du Nébulmonde. Elles ont immigré sur Golarion après la Chute de la pierre-étoile."
  },
  {
    "key" : "worlanisi",
    "name" : "Worlanisi",
    "description" : "A creature with this trait is a member of the worlanisi ancestry. They are small, incredibly lucky, four-armed telepaths with bright blue skin. An ability with this trait can be used or selected only by worlanisis."
  },
  {
    "key" : "xulgath",
    "name" : "Xulgath",
    "description" : "Ces créatures reptiliennes souterraines ont tendance à posséder une vision dans le noir et une odeur effroyable."
  },
  {
    "key" : "yaksha",
    "name" : "Yaksha",
    "description" : ""
  },
  {
    "key" : "yaoguai",
    "name" : "Yaoguai",
    "description" : ""
  },
  {
    "key" : "zombie",
    "name" : "Zombi",
    "description" : "Ces morts-vivants sont des cadavres pourrissants qui ont faim de chair vivante."
  },
  {
    "key" : "area",
    "name" : "Zone",
    "description" : "Les armes dotées de ce trait ne peuvent tirer qu'en utilisant l'action Tir de zone."
  }
];
