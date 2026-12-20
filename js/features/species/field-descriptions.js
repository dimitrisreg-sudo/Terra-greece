import { broadleafProfiles } from './broadleaf-profiles.js';
import { coniferProfiles } from './conifer-profiles.js';
import { fishProfiles } from './fish-profiles.js';
// Original Greek field-identification summaries; one reference per taxon.
export const fieldDescriptions = Object.freeze({
  "Accipiter brevipes": {
    "text": "Μικρό αρπακτικό με σχετικά μυτερές φτερούγες και μακριά ραβδωτή ουρά. Το αρσενικό έχει γαλαζόγκριζη ράχη, ανοιχτές κάτω επιφάνειες φτερούγων με μαύρες κορυφές και κοκκινοκάστανο μάτι.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130489"
  },
  "Accipiter gentilis": {
    "text": "Δυνατό δασόβιο αρπακτικό με πλατιές φτερούγες, μακριά ουρά και έντονο λευκό φρύδι. Τα ενήλικα έχουν γκριζογάλαζη ράχη και λεπτές γκρίζες ραβδώσεις κάτω, ενώ τα νεαρά είναι καστανά με κάθετα στίγματα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130487"
  },
  "Accipiter nisus": {
    "text": "Μικρό, ευκίνητο αρπακτικό με κοντές στρογγυλεμένες φτερούγες και μακριά ραβδωτή ουρά. Το αρσενικό έχει γκριζογάλαζη ράχη και πορτοκαλί εγκάρσιες ραβδώσεις στο στήθος· το μεγαλύτερο θηλυκό είναι πιο καστανόγκριζο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130488"
  },
  "Aegithalos caudatus": {
    "text": "Πολύ μικρό, στρογγυλόσωμο πτηνό με δυσανάλογα μακριά ουρά, μικρό ράμφος και ασπρόμαυρο φτέρωμα με ροζ αποχρώσεις στα πλευρά. Ο χρωματισμός του κεφαλιού ποικίλλει ανά υποείδος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130940"
  },
  "Aegolius funereus": {
    "text": "Μικρή δασόβια κουκουβάγια με μεγάλο στρογγυλό κεφάλι, κίτρινα μάτια και ανοιχτό δίσκο προσώπου με σκούρο περίγραμμα. Η καστανή ράχη έχει πολλές λευκές κηλίδες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130742"
  },
  "Aegypius monachus": {
    "text": "Τεράστιος γύπας με πολύ πλατιές φτερούγες και σχεδόν ομοιόμορφο σκούρο καστανό φτέρωμα. Το μεγάλο κεφάλι έχει αραιό χνούδι και γύρω από τον λαιμό σχηματίζεται παχύ περιλαίμιο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130478"
  },
  "Alauda arvensis": {
    "text": "Μεσαία σταρήθρα με ανοιχτό καστανό φτέρωμα, λεπτές σκούρες ραβδώσεις και μικρό ανασηκώσιμο λοφίο. Κατά την πτήση φαίνονται οι λευκές εξωτερικές άκρες της ουράς.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130803"
  },
  "Alcedo atthis": {
    "text": "Μικρό, συμπαγές υδρόβιο πτηνό με αστραφτερή μπλε ράχη, πορτοκαλί κάτω μέρος, λευκές κηλίδες στο πλάι του λαιμού και πολύ μακρύ μυτερό ράμφος. Στο θηλυκό η βάση του κάτω ράμφους είναι συχνά πορτοκαλί.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130758"
  },
  "Alectoris chukar": {
    "text": "Πέρδικα με κοκκινωπό ράμφος και πόδια, καστανόγκριζη ράχη, μαύρο περιλαίμιο γύρω από ανοιχτόχρωμο λάρυγγα και έντονες ζώνες στα πλευρά. Ο λαιμός της συχνά έχει υπόξανθη απόχρωση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130530"
  },
  "Alectoris graeca": {
    "text": "Γκριζογάλαζη πέρδικα με κόκκινα πόδια και ράμφος, καθαρό λευκό λάρυγγα που περιβάλλεται από μαύρη ταινία και εναλλασσόμενες καστανές, μαύρες και λευκές ραβδώσεις στα πλευρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130531"
  },
  "Anas acuta": {
    "text": "Κομψή πάπια με μακρύ λαιμό και μυτερή ουρά. Το αρσενικό στην αναπαραγωγική περίοδο έχει σοκολατί κεφάλι, λευκό λαιμό και γκρίζο σώμα με δύο μακριά κεντρικά φτερά ουράς· το θηλυκό είναι καστανό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130426"
  },
  "Anas crecca": {
    "text": "Πολύ μικρή πάπια. Το αρσενικό έχει καστανό κεφάλι με πλατιά πράσινη περιοχή γύρω από το μάτι, γκρι σώμα και κιτρινωπή κηλίδα κάτω από την ουρά. Το θηλυκό είναι καστανό με πράσινο κάτοπτρο στη φτερούγα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130424"
  },
  "Anas platyrhynchos": {
    "text": "Μεγάλη πάπια με έντονο φυλετικό διμορφισμό. Το αρσενικό έχει μεταλλικό πράσινο κεφάλι, λευκό περιλαίμιο, καστανό στήθος και κίτρινο ράμφος. Το θηλυκό είναι καστανό με σκούρα στίγματα· και τα δύο φέρουν μπλε κάτοπτρο φτερούγας.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130425"
  },
  "Anser albifrons": {
    "text": "Γκριζοκάστανη χήνα με μαύρες ακανόνιστες ραβδώσεις στην κοιλιά των ενηλίκων και χαρακτηριστική λευκή περιοχή γύρω από τη βάση του ράμφους. Τα πόδια είναι συνήθως πορτοκαλί και το ράμφος ροζέ ή πορτοκαλί.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130408"
  },
  "Anser anser": {
    "text": "Μεγαλόσωμη χήνα με γκριζοκάστανο, σχετικά ομοιόμορφο φτέρωμα, στιβαρό ροζέ ή πορτοκαλί ράμφος και ροζ πόδια. Στην πτήση φαίνονται οι ανοιχτόχρωμες γκρίζες μπροστινές επιφάνειες των φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130410"
  },
  "Anser erythropus": {
    "text": "Σχετικά μικρή γκριζοκάστανη χήνα με κοντό ροζ ράμφος και χαρακτηριστικό κίτρινο δακτύλιο γύρω από το μάτι. Στα ενήλικα η λευκή μετωπική κηλίδα επεκτείνεται ψηλά και η κοιλιά φέρει σκούρες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130409"
  },
  "Aquila chrysaetos": {
    "text": "Μεγάλος αετός με σκούρο καστανό σώμα, χρυσαφί αυχένα και πλατιές φτερούγες. Τα νεαρά συχνά έχουν λευκές περιοχές στην ουρά και στη βάση των ερετικών φτερών, με σκούρα άκρα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130500"
  },
  "Aquila clanga": {
    "text": "Γεροδεμένος, συνήθως σκούρος καστανός αετός με πλατιές φτερούγες και σχετικά κοντή ουρά. Τα νεαρά συχνά φέρουν σειρές ανοιχτόχρωμων κηλίδων στη ράχη και στις φτερούγες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130496"
  },
  "Aquila fasciata": {
    "text": "Μεσαίος προς μεγάλος αετός με μακριές φτερούγες. Τα ενήλικα έχουν λευκωπό σώμα με λεπτές σκούρες γραμμές, σκούρα φτερά πτήσης και ουρά με πλατιά μαύρη τελική ζώνη· τα νεαρά είναι πιο καστανοκόκκινα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130503"
  },
  "Aquila heliaca": {
    "text": "Μεγάλος, στιβαρός αετός με σκούρο καστανό φτέρωμα, ανοιχτόχρωμη χρυσοκίτρινη κορώνα και αυχένα και συχνά λευκές κηλίδες στους ώμους. Τα νεαρά είναι πολύ πιο ανοιχτά και ραβδωτά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130498"
  },
  "Aquila pomarina": {
    "text": "Μεσαίου μεγέθους καστανός αετός με σχετικά μικρό κεφάλι και συχνά ανοιχτότερες καλυπτήριες περιοχές στις φτερούγες από τα σκούρα ερετικά φτερά. Πολύ παρόμοιος με τον στικταετό, απαιτεί συνδυασμό χαρακτηριστικών.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130495"
  },
  "Ardea alba": {
    "text": "Μεγάλος λευκός ερωδιός με πολύ μακρύ λαιμό και ψηλά σκούρα πόδια. Το ράμφος είναι συνήθως κίτρινο εκτός αναπαραγωγής, αλλά μπορεί να σκουραίνει κατά την περίοδο αναπαραγωγής.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?epi=207&id=130383"
  },
  "Ardea cinerea": {
    "text": "Μεγάλος ερωδιός με γκρίζα ράχη και φτερούγες, λευκό κεφάλι, μαύρη λωρίδα που καταλήγει σε φτερά αυχένα και μακρύ κιτρινωπό ράμφος. Τα νεαρά έχουν πιο μονότονο γκρίζο φτέρωμα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130384"
  },
  "Ardea purpurea": {
    "text": "Λεπτόσωμος ερωδιός με σκούρες γκρι φτερούγες, κοκκινοκάστανο λαιμό με μαύρες επιμήκεις γραμμές και σκουρόχρωμη κορώνα. Τα νεαρά είναι πιο ανοιχτά, με περισσότερες καστανές αποχρώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130385"
  },
  "Ardeola ralloides": {
    "text": "Μικρός ερωδιός με υπόξανθο ή καστανό σώμα και ραβδωτό λαιμό. Όταν ανοίγει τις φτερούγες του, αποκαλύπτονται εντυπωσιακές λευκές επιφάνειες που δεν φαίνονται εύκολα όταν κάθεται.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130377"
  },
  "Asio flammeus": {
    "text": "Μεσαία κουκουβάγια με ανοιχτό καστανό ραβδωτό φτέρωμα, κίτρινα μάτια που περιβάλλονται από σκούρες κηλίδες και πολύ μικρές τούφες στο κεφάλι. Οι κάτω επιφάνειες των φτερούγων εμφανίζουν έντονες μαύρες περιοχές.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130740"
  },
  "Asio otus": {
    "text": "Λεπτή κουκουβάγια με μακριές τούφες πάνω από το κεφάλι, πορτοκαλί μάτια και καστανογκρίζο φτέρωμα με κατακόρυφες και εγκάρσιες σκούρες γραμμές. Ο δίσκος του προσώπου είναι θερμός πορτοκαλοκάστανος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130739"
  },
  "Athene noctua": {
    "text": "Μικρή κουκουβάγια με συμπαγές σώμα, επίπεδο κεφάλι, έντονα κίτρινα μάτια και υπόλευκα φρύδια. Η καστανή ράχη φέρει λευκές κηλίδες και το ανοιχτό κάτω μέρος σκούρες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130733"
  },
  "Aythya ferina": {
    "text": "Καταδυόμενη πάπια με κεκλιμένο μέτωπο και συμπαγές σώμα. Το αρσενικό έχει καστανοκόκκινο κεφάλι, μαύρο στήθος και ασημόγκριζη ράχη· το θηλυκό είναι καφεγκρίζο με ανοιχτές περιοχές γύρω από το ράμφος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130434"
  },
  "Aythya fuligula": {
    "text": "Καταδυόμενη πάπια με μικρό λοφίο στον αυχένα και χαρακτηριστικά κίτρινα μάτια. Το αρσενικό έχει έντονο ασπρόμαυρο φτέρωμα με λευκά πλευρά, ενώ το θηλυκό είναι κυρίως σκούρο καστανό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130436"
  },
  "Aythya nyroca": {
    "text": "Μικρή καταδυόμενη πάπια με πλούσιο καστανοκόκκινο φτέρωμα και καθαρά λευκή περιοχή κάτω από την ουρά. Τα ενήλικα αρσενικά έχουν λευκή ίριδα, ενώ τα θηλυκά έχουν πιο θαμπό καστανό χρώμα και σκούρα μάτια.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130435"
  },
  "Bombina bombina": {
    "text": "Μικρό αμφίβιο με γκριζοκάστανη, κονδυλώδη ράχη και επίπεδο σώμα. Η σκούρα κοιλιακή επιφάνεια φέρει έντονες πορτοκαλί ή κόκκινες κηλίδες και συχνά μικρές λευκές κουκκίδες.",
    "source": "https://www.herpetofauna.gr/species/bombina-bombina/"
  },
  "Bombina variegata": {
    "text": "Μικρό αμφίβιο με τραχιά, γκριζοκάστανη ράχη και καρδιόσχημες κόρες. Η κοιλιά έχει εκτεταμένες κίτρινες κηλίδες ανάμεσα σε σκούρες γκρι περιοχές, οι οποίες λειτουργούν ως προειδοποιητικός χρωματισμός.",
    "source": "https://www.herpetofauna.gr/species/bombina-variegata/"
  },
  "Botaurus stellaris": {
    "text": "Μεσαίος προς μεγάλος ερωδιός με κιτρινοκάστανο φτέρωμα, γεμάτο μαύρες ραβδώσεις που τον κάνουν δυσδιάκριτο στα καλάμια. Έχει στιβαρό λαιμό, αιχμηρό ράμφος και συχνά στήνεται κατακόρυφα όταν ανησυχεί.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130371"
  },
  "Bubo bubo": {
    "text": "Πολύ μεγάλη κουκουβάγια με μεγάλα πορτοκαλί μάτια, μακριές χαρακτηριστικές τούφες και πυκνό καστανό φτέρωμα με σκούρες γραμμές και κηλίδες. Το σώμα είναι ογκώδες και τα πόδια ισχυρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130726"
  },
  "Bucephala clangula": {
    "text": "Συμπαγής καταδυόμενη πάπια με στρογγυλό κεφάλι και κίτρινα μάτια. Το αρσενικό έχει πρασινόμαυρο κεφάλι με λευκή κυκλική κηλίδα κοντά στο ράμφος και ασπρόμαυρο σώμα· το θηλυκό έχει καφέ κεφάλι και γκριζωπό σώμα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130452"
  },
  "Bufo bufo": {
    "text": "Στιβαρός φρύνος με τραχύ, γεμάτο εξογκώματα δέρμα, καστανό έως γκριζωπό χρώμα και μεγάλους αδένες πίσω από τα μάτια. Τα μάτια έχουν χαρακτηριστική χαλκόχρωμη ίριδα και οριζόντια κόρη.",
    "source": "https://www.herpetofauna.gr/species/bufo-bufo/"
  },
  "Bufotes viridis": {
    "text": "Φρύνος με ανοιχτό γκρι ή κιτρινωπό υπόβαθρο και ευδιάκριτες πράσινες, ακανόνιστες κηλίδες. Το τραχύ δέρμα συχνά έχει μικρά κοκκινωπά εξογκώματα, ιδιαίτερα στα πλάγια.",
    "source": "https://www.herpetofauna.gr/species/bufotes-viridis/"
  },
  "Burhinus oedicnemus": {
    "text": "Μεσαίο παρυδάτιο ξηρών, ανοιχτών εκτάσεων με αμμοκάστανο ραβδωτό φτέρωμα, μεγάλα κίτρινα μάτια και ισχυρά κιτρινωπά πόδια. Το κοντό ράμφος είναι κιτρινωπό με μαύρη άκρη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130580"
  },
  "Buteo buteo": {
    "text": "Μεσαίο αρπακτικό με πλατιές, στρογγυλεμένες φτερούγες και σχετικά κοντή ουρά. Ο χρωματισμός ποικίλλει πολύ, από σχεδόν λευκό έως σκούρο καστανό, συνήθως με σκούρες κηλίδες και λεπτές εγκάρσιες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130491"
  },
  "Buteo rufinus": {
    "text": "Μεγαλόσωμη γερακίνα με μακριές, πλατιές φτερούγες και συχνά θερμές καστανοκόκκινες αποχρώσεις. Πολλά άτομα έχουν ανοιχτό κεφάλι και ουρά, σκούρα κοιλιά ή ευδιάκριτες κηλίδες στις αρθρώσεις των φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130492"
  },
  "Canis aureus": {
    "text": "Κυνοειδές μεσαίου μεγέθους, με κιτρινοκάστανο τρίχωμα, πιο σκούρα ράχη, μυτερό ρύγχος και σχετικά κοντή, φουντωτή ουρά. Είναι μικρότερο και λεπτότερο από τον λύκο.",
    "source": "https://academic.oup.com/mspecies/article/50/957/14/4972817"
  },
  "Canis lupus": {
    "text": "Μεγάλο κυνοειδές με ισχυρό σώμα, ψηλά πόδια, όρθια τριγωνικά αυτιά και πλατύ ρύγχος. Το πυκνό τρίχωμα είναι συνήθως μίγμα γκρι, καστανού και μαύρου, με ανοιχτότερη κοιλιά και σκουρόχρωμη άκρη ουράς.",
    "source": "https://animaldiversity.org/accounts/Canis_lupus/"
  },
  "Capra hircus": {
    "text": "Ο κρητικός αίγαγρος, η άγρια μορφή που αφορά τη συλλογή, έχει καστανό τρίχωμα, σκούρα ραχιαία γραμμή και λεπτά, δυνατά άκρα. Τα αρσενικά φέρουν μεγάλα προς τα πίσω κυρτωμένα κέρατα και συχνά γένι.",
    "source": "https://www.animaldiversity.org/accounts/Capra_hircus/"
  },
  "Capreolus capreolus": {
    "text": "Μικρό ελαφοειδές με λεπτά πόδια, κοντή ουρά και ευδιάκριτη ανοιχτόχρωμη περιοχή στους γλουτούς. Το τρίχωμα είναι κοκκινοκάστανο το καλοκαίρι και γκριζοκάστανο τον χειμώνα. Τα αρσενικά έχουν μικρά διακλαδισμένα κέρατα.",
    "source": "https://ofb.gouv.fr/especes/chevreuil-capreolus-capreolus"
  },
  "Caprimulgus europaeus": {
    "text": "Νυκτόβιο πτηνό με γκριζοκάστανο καμουφλάζ, πλατύ κεφάλι, πολύ μικρό ράμφος αλλά μεγάλο άνοιγμα στόματος και μακριές μυτερές φτερούγες. Τα αρσενικά εμφανίζουν λευκές κηλίδες στις φτερούγες και στην ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130746"
  },
  "Carduelis carduelis": {
    "text": "Μικρό σποροφάγο με χαρακτηριστική κόκκινη μάσκα προσώπου, ασπρόμαυρο κεφάλι και έντονη κίτρινη ζώνη στις μαύρες φτερούγες. Τα νεαρά αποκτούν το κόκκινο πρόσωπο μετά την πρώτη ηλικία.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131025"
  },
  "Cervus elaphus": {
    "text": "Μεγάλο ελαφοειδές με κοκκινοκάστανο καλοκαιρινό τρίχωμα, σκουρότερο χειμερινό μανδύα και ανοιχτόχρωμη περιοχή γύρω από την ουρά. Τα αρσενικά αναπτύσσουν μεγάλα πολυδιακλαδισμένα κέρατα που ανανεώνονται κάθε χρόνο.",
    "source": "https://www.biokids.umich.edu/critters/Cervus_elaphus/"
  },
  "Chloris chloris": {
    "text": "Γεροδεμένο σποροφάγο με ισχυρό κωνικό ράμφος, ελαιοπράσινο φτέρωμα και ευδιάκριτες κίτρινες επιφάνειες στις άκρες των φτερούγων και της ουράς. Τα αρσενικά είναι συνήθως ζωηρότερα από τα θηλυκά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131024"
  },
  "Ciconia ciconia": {
    "text": "Μεγάλο κατάλευκο πτηνό με μαύρα φτερά πτήσης, μακρύ κόκκινο ράμφος και ψηλά κόκκινα πόδια. Πετά με τεντωμένο τον λαιμό, σε αντίθεση με τους περισσότερους ερωδιούς.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130389"
  },
  "Ciconia nigra": {
    "text": "Μεγάλος πελαργός με γυαλιστερό μαύρο σώμα, λευκή κοιλιά και κόκκινο ράμφος και πόδια. Τα νεαρά έχουν καστανότερο φτέρωμα και λιγότερο έντονο χρωματισμό των γυμνών μερών.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130388"
  },
  "Circaetus gallicus": {
    "text": "Μεγάλο αρπακτικό με στρογγυλεμένο, σχετικά ογκώδες κεφάλι και έντονα κιτρινωπά μάτια. Το κάτω μέρος είναι συχνά ανοιχτό με σκούρες κηλίδες και εγκάρσιες ζώνες, ενώ ο λαιμός μπορεί να είναι πιο καστανός.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130480"
  },
  "Circus aeruginosus": {
    "text": "Μεγαλόσωμος κίρκος με μακριές φτερούγες και χαμηλή πτήση πάνω από υγροτόπους. Το αρσενικό συνδυάζει καστανό σώμα με γκρίζες και μαύρες περιοχές στις φτερούγες, ενώ το θηλυκό είναι κυρίως καφέ με κρεμ κεφάλι.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130482"
  },
  "Circus cyaneus": {
    "text": "Λεπτόσωμο αρπακτικό με μακριά ουρά και φτερούγες. Το ενήλικο αρσενικό είναι γκριζογάλαζο με μαύρες άκρες φτερούγων, ενώ τα θηλυκά και νεαρά είναι καστανά με χαρακτηριστική λευκή περιοχή πάνω από την ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130483"
  },
  "Circus pygargus": {
    "text": "Μικρότερος, πολύ λεπτός κίρκος με στενές φτερούγες. Το ενήλικο αρσενικό είναι γκρίζο με μαύρες άκρες και εμφανή σκούρα εγκάρσια ταινία στις φτερούγες· το θηλυκό είναι καστανό με ανοιχτόχρωμο ουροπύγιο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130485"
  },
  "Coloeus monedula": {
    "text": "Μικρό κορακοειδές με μαύρο σώμα, γκριζωπό αυχένα και πλάγια κεφαλιού, κοντό μαύρο ράμφος και χαρακτηριστικά ανοιχτά γαλανά ή γκριζωπά μάτια στα ενήλικα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130992"
  },
  "Columba livia": {
    "text": "Μεσαίο περιστέρι με γκριζογάλαζο φτέρωμα, μεταλλικές πράσινες και πορφυρές ανταύγειες στον λαιμό και δύο σκούρες εγκάρσιες γραμμές στις φτερούγες. Οι αγριεμένοι οικόσιτοι πληθυσμοί παρουσιάζουν μεγάλη ποικιλία χρωμάτων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130701"
  },
  "Columba oenas": {
    "text": "Μεσαίο περιστέρι με γκριζογάλαζο σώμα, πρασινωπή μεταλλική λάμψη στον λαιμό, ροζέ στήθος και βραχείες σκούρες γραμμές στις φτερούγες. Απουσιάζουν οι μεγάλες λευκές κηλίδες της φάσσας.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130702"
  },
  "Columba palumbus": {
    "text": "Μεγάλο περιστέρι με γκριζογάλαζο σώμα και ροζ στήθος. Τα ενήλικα έχουν χαρακτηριστικές λευκές κηλίδες στα πλάγια του λαιμού και έντονες λευκές ζώνες στις φτερούγες κατά την πτήση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130703"
  },
  "Coracias garrulus": {
    "text": "Εντυπωσιακό πτηνό με τιρκουάζ κεφάλι και κάτω μέρος, καστανοκόκκινη ράχη και γαλάζιες φτερούγες με σκούρα ερετικά φτερά. Έχει μεγάλο κεφάλι, ισχυρό μαύρο ράμφος και σχετικά κοντή ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130764"
  },
  "Corvus corax": {
    "text": "Μεγάλο, κατάμαυρο κορακοειδές με ισχυρό βαρύ ράμφος, μακριά φτερά στον λαιμό και έντονα σφηνοειδή ουρά κατά την πτήση. Το φτέρωμα αποκτά συχνά μεταλλική λάμψη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130996"
  },
  "Corvus cornix": {
    "text": "Κορακοειδές με ευδιάκριτο γκρίζο σώμα σε αντίθεση με μαύρο κεφάλι, λαιμό, φτερούγες και ουρά. Το ράμφος και τα πόδια είναι μαύρα· το γκριζόμαυρο σχέδιο είναι παρόμοιο και στα δύο φύλα.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/hooded-crow"
  },
  "Corvus corone": {
    "text": "Κορακοειδές με σχεδόν ομοιόμορφο μαύρο φτέρωμα και μαύρο ράμφος. Είναι μικρότερο από τον κόρακα και έχει λιγότερο σφηνοειδή ουρά και πιο ομαλό φτέρωμα στον λαιμό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130994"
  },
  "Corvus frugilegus": {
    "text": "Μεσαίο προς μεγάλο κορακοειδές με μαύρο φτέρωμα και πορφυρή λάμψη. Τα ενήλικα ξεχωρίζουν από την ανοιχτόχρωμη γυμνή περιοχή γύρω από τη βάση του μυτερού ράμφους, που απουσιάζει στα νεαρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130993"
  },
  "Coturnix coturnix": {
    "text": "Μικρό, συμπαγές ορνιθόμορφο με αχυρόχρωμο φτέρωμα, σκούρες ραβδώσεις στη ράχη και ανοιχτές γραμμές στο κεφάλι. Τα αρσενικά συχνά φέρουν πιο έντονο σκούρο σχέδιο στον λαιμό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130537"
  },
  "Crex crex": {
    "text": "Μεσαίο πτηνό με καστανή ράχη γεμάτη σκούρες γραμμές, γκριζωπό πρόσωπο και στήθος και καστανοκόκκινες ραβδώσεις στα πλευρά. Σε πτήση διακρίνονται οι θερμές καστανοκόκκινες φτερούγες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130553"
  },
  "Cuculus canorus": {
    "text": "Λεπτόσωμο πτηνό με γκρι φτέρωμα στη ράχη, ανοιχτό κάτω μέρος με σκούρες εγκάρσιες γραμμές και μακριά ουρά. Ορισμένα θηλυκά έχουν χαρακτηριστική καστανοκόκκινη μορφή αντί της γκρι.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130717"
  },
  "Cyanistes caeruleus": {
    "text": "Μικρόσωμο πτηνό με γαλάζια κορώνα, φτερούγες και ουρά, λευκό πρόσωπο με σκούρες γραμμές, πρασινωπή ράχη και κιτρινωπή κοιλιά. Τα νεαρά έχουν πιο θαμπό χρωματισμό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?epi=207&id=130949"
  },
  "Cygnus cygnus": {
    "text": "Μεγάλος λευκός κύκνος με μακρύ, συχνά πιο ευθυτενή λαιμό και μαυροκίτρινο ράμφος. Η κίτρινη περιοχή επεκτείνεται συνήθως σαν σφήνα προς την άκρη του ράμφους, χωρίς το μαύρο εξόγκωμα του κοινού κύκνου.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130404"
  },
  "Cygnus olor": {
    "text": "Μεγάλος λευκός κύκνος με μακρύ, συχνά καμπυλωμένο λαιμό, πορτοκαλί ράμφος με μαύρη βάση και χαρακτηριστικό μαύρο εξόγκωμα στο μέτωπο. Τα νεαρά είναι γκριζοκάστανα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130402"
  },
  "Dama dama": {
    "text": "Μεσαίο ελαφοειδές με καστανό τρίχωμα που το καλοκαίρι συχνά φέρει λευκές κηλίδες. Τα αρσενικά έχουν πλατιά κέρατα σαν παλάμη. Η μακριά, σκουρόχρωμη ουρά ξεχωρίζει πάνω στην ανοιχτή περιοχή των γλουτών.",
    "source": "https://animaldiversity.org/accounts/Dama_dama/"
  },
  "Dendrocopos leucotos": {
    "text": "Δρυοκολάπτης με ασπρόμαυρη, ραβδωτή ράχη και χαρακτηριστική μεγάλη λευκή περιοχή χαμηλά στη ράχη, ραβδωτά πλευρά και ροζ κάτω μέρος της ουράς. Το αρσενικό έχει κόκκινη κορώνα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130782"
  },
  "Dendrocopos major": {
    "text": "Μεσαίος δρυοκολάπτης με μαύρη ράχη, μεγάλες λευκές κηλίδες στους ώμους και έντονο κόκκινο κάτω από την ουρά. Το αρσενικό έχει κόκκινη κηλίδα στον αυχένα, ενώ τα νεαρά κόκκινη κορώνα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130779"
  },
  "Dendrocopos syriacus": {
    "text": "Ασπρόμαυρος δρυοκολάπτης με μεγάλες λευκές επιφάνειες στους ώμους και κόκκινο κάτω από την ουρά. Διαφέρει από τον πευκοδρυοκολάπτη κυρίως στο ότι η μαύρη γραμμή του μάγουλου δεν ενώνεται με τον αυχένα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130780"
  },
  "Dendrocoptes medius": {
    "text": "Ασπρόμαυρος δρυοκολάπτης με κόκκινη κορώνα και στα δύο φύλα, ανοιχτό πρόσωπο χωρίς έντονη μαύρη λωρίδα στο μάγουλο και ραβδωτά πλευρά. Το κάτω μέρος της ουράς έχει ροζ απόχρωση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130781"
  },
  "Dryobates minor": {
    "text": "Πολύ μικρός ασπρόμαυρος δρυοκολάπτης με εγκάρσιες λευκές γραμμές στην πλάτη και χωρίς κόκκινο κάτω από την ουρά. Το αρσενικό έχει κόκκινη κορώνα, ενώ το θηλυκό έχει ανοιχτόχρωμο μέτωπο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130783"
  },
  "Dryocopus martius": {
    "text": "Μεγάλος δρυοκολάπτης με σχεδόν ομοιόμορφο μαύρο φτέρωμα, ισχυρό ανοιχτόχρωμο ράμφος και ανοιχτά μάτια. Το αρσενικό έχει κόκκινο το πάνω μέρος του κεφαλιού, το θηλυκό κυρίως τον αυχένα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130777"
  },
  "Egretta garzetta": {
    "text": "Κομψός, κατάλευκος ερωδιός με λεπτό μαύρο ράμφος, μαύρα πόδια και έντονα κίτρινα δάχτυλα. Στην αναπαραγωγική περίοδο εμφανίζει μακριά διακοσμητικά φτερά στον αυχένα και τη ράχη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130381"
  },
  "Elaphe quatuorlineata": {
    "text": "Μεγάλο, γεροδεμένο φίδι. Τα ενήλικα έχουν κιτρινοκάστανη ή γκριζοκάστανη ράχη με τέσσερις χαρακτηριστικές σκούρες επιμήκεις γραμμές. Τα νεαρά διαφέρουν, με μεγάλες σκούρες κηλίδες.",
    "source": "https://www.herpetofauna.gr/species/elaphe-quatuorlineata/"
  },
  "Emys orbicularis": {
    "text": "Νεροχελώνα με σκούρο, σχετικά οβάλ κέλυφος και πολυάριθμα μικρά κίτρινα στίγματα στον λαιμό, το κεφάλι και τα πόδια. Το καβούκι συχνά εμφανίζει κιτρινωπές γραμμές.",
    "source": "https://www.herpetofauna.gr/species/emys-orbicularis/"
  },
  "Erithacus rubecula": {
    "text": "Μικρό, στρογγυλόσωμο πτηνό με χαρακτηριστικό πορτοκαλοκόκκινο πρόσωπο και στήθος, καστανή ράχη και ανοιχτόχρωμη κοιλιά. Τα νεαρά δεν έχουν το κόκκινο στήθος και εμφανίζουν καστανές κηλίδες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130847"
  },
  "Falco biarmicus": {
    "text": "Μεσαίο προς μεγάλο γεράκι με μυτερές φτερούγες, ανοιχτό ραβδωτό κάτω μέρος και χαρακτηριστικό καστανοκόκκινο χρωματισμό στην κορυφή του κεφαλιού και στον αυχένα των ενηλίκων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130515"
  },
  "Falco cherrug": {
    "text": "Μεγάλο γεράκι με πλατιές σχετικά μυτερές φτερούγες, καστανή ράχη, ανοιχτό κεφάλι και υπόλευκο στήθος με σκούρα επιμήκη στίγματα. Η σκούρα λωρίδα στο μάγουλο είναι συνήθως πιο αδύναμη από του πετρίτη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130516"
  },
  "Falco columbarius": {
    "text": "Μικρό, συμπαγές γεράκι με σχετικά κοντές μυτερές φτερούγες. Το αρσενικό είναι γκριζογάλαζο από πάνω και υπόξανθο με σκούρες ραβδώσεις από κάτω, ενώ το θηλυκό έχει κυρίως καστανές αποχρώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130512"
  },
  "Falco eleonorae": {
    "text": "Λεπτόσωμο γεράκι με πολύ μακριές φτερούγες και ουρά. Εμφανίζει ανοιχτή μορφή με ανοιχτόχρωμο, ραβδωτό στήθος και σκούρα μάσκα, αλλά και σχεδόν ομοιόμορφη σκουρόχρωμη μορφή.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130514"
  },
  "Falco naumanni": {
    "text": "Μικρό γεράκι που μοιάζει με το βραχοκιρκίνεζο. Το αρσενικό έχει γκριζογάλαζο κεφάλι και καστανοκόκκινη ράχη χωρίς τα έντονα σκούρα στίγματα του συγγενικού είδους. Τα θηλυκά διακρίνονται δυσκολότερα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130509"
  },
  "Falco peregrinus": {
    "text": "Δυνατό γεράκι με μυτερές φτερούγες, γκριζογάλαζη ράχη και χαρακτηριστική πλατιά μαύρη λωρίδα στα μάγουλα. Τα ενήλικα έχουν ανοιχτό κάτω μέρος με εγκάρσιες σκούρες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130518"
  },
  "Falco subbuteo": {
    "text": "Μικρό, κομψό γεράκι με πολύ μυτερές φτερούγες, γκριζόμαυρη ράχη και λευκό στήθος με κάθετες σκούρες ραβδώσεις. Τα ενήλικα έχουν χαρακτηριστικά σκουροκόκκινα φτερά στους μηρούς και κάτω από την ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130513"
  },
  "Falco tinnunculus": {
    "text": "Μικρό γεράκι με μακριά ουρά και καστανοκόκκινη ράχη με σκούρα στίγματα. Το αρσενικό έχει γκρι κεφάλι και ουρά με μαύρη τελική ζώνη, ενώ το θηλυκό είναι καστανό και πιο έντονα ραβδωτό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130510"
  },
  "Falco vespertinus": {
    "text": "Μικρό γεράκι με έντονο φυλετικό διμορφισμό. Το αρσενικό έχει σκούρο γκρίζο φτέρωμα, κοκκινωπούς μηρούς και κόκκινα πόδια· το θηλυκό εμφανίζει πορτοκαλόξανθο κεφάλι και στήθος με γκριζωπή ραβδωτή ράχη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130511"
  },
  "Felis silvestris": {
    "text": "Αγριόγατα με πυκνό γκριζοκάστανο ραβδωτό τρίχωμα και στιβαρή όψη. Χαρακτηριστική είναι η παχιά κυλινδρική ουρά, με σκούρους δακτυλίους και αμβλεία μαύρη άκρη· η διάκριση από υβρίδια δεν είναι πάντοτε εύκολη.",
    "source": "https://animaldiversity.org/accounts/Felis_silvestris/"
  },
  "Fringilla coelebs": {
    "text": "Σποροφάγο πτηνό με δύο ευδιάκριτες λευκές ζώνες στις φτερούγες. Το αρσενικό έχει γαλαζόγκριζο κεφάλι και κοκκινοκάστανο στήθος, ενώ το θηλυκό είναι κυρίως γκριζοκάστανο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131018"
  },
  "Fulica atra": {
    "text": "Στρογγυλόσωμο υδρόβιο πτηνό με σκούρο γκριζόμαυρο φτέρωμα, έντονα λευκό ράμφος και λευκή μετωπική πλάκα. Τα μακριά δάχτυλα φέρουν πλευρικούς λοβούς που διευκολύνουν την κολύμβηση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130559"
  },
  "Galerida cristata": {
    "text": "Σταρήθρα με καστανό φτέρωμα, σκούρες ραβδώσεις στο στήθος και ευδιάκριτο μυτερό λοφίο που συχνά φαίνεται ακόμη και χαμηλωμένο. Έχει σχετικά μακρύ, ελαφρά κυρτό ράμφος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130798"
  },
  "Gallinago gallinago": {
    "text": "Μικρό παρυδάτιο με πολύ μακρύ, ίσιο ράμφος, ραβδωτό καστανό κεφάλι και φωτεινές επιμήκεις λωρίδες στη σκούρα ράχη. Η κοιλιά είναι πιο ανοιχτή και η απότομη πτήση συχνά τεθλασμένη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130614"
  },
  "Gallinago media": {
    "text": "Παρόμοιο με το κοινό μπεκατσίνι, αλλά πιο ογκώδες, με σχετικά κοντύτερο ράμφος και πιο εκτεταμένες σκούρες ραβδώσεις στην κοιλιά. Στα ενήλικα διακρίνεται περισσότερο λευκό στις εξωτερικές άκρες της ουράς.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130615"
  },
  "Gallinula chloropus": {
    "text": "Υδρόβιο πτηνό με σκούρο γκριζόμαυρο σώμα, καστανές φτερούγες, λευκή γραμμή στα πλευρά και λευκές περιοχές κάτω από την ουρά. Το ράμφος είναι κόκκινο με κίτρινη άκρη και τα πόδια κιτρινοπράσινα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130555"
  },
  "Garrulus glandarius": {
    "text": "Κορακοειδές με ροδοκάστανο σώμα, μαύρη λωρίδα στα μάγουλα και χαρακτηριστική έντονα γαλάζια, μαύρα ραβδωτή κηλίδα στις φτερούγες. Σε πτήση φαίνεται το λευκό ουροπύγιο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130979"
  },
  "Grus grus": {
    "text": "Πολύ ψηλό πτηνό με γκρίζο σώμα, μαύρο λαιμό, λευκές περιοχές στο κεφάλι και κόκκινη γυμνή κηλίδα στην κορυφή. Τα μακριά φτερά της πίσω ράχης σχηματίζουν χαρακτηριστική χαλαρή τούφα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130563"
  },
  "Gypaetus barbatus": {
    "text": "Πολύ μεγάλο αρπακτικό με μακριές σχετικά στενές φτερούγες και ρομβοειδή ουρά. Τα ενήλικα έχουν σκούρα φτερά πτήσης, ανοιχτό ή σκουριασμένο πορτοκαλί σώμα και χαρακτηριστικές μαύρες τρίχες κάτω από το ράμφος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130472"
  },
  "Gyps fulvus": {
    "text": "Μεγάλος γύπας με πλατιά φτερούγες, ανοιχτό καστανό σώμα και σκούρα φτερά πτήσης. Το μικρό κεφάλι και ο λαιμός καλύπτονται από ανοιχτόχρωμο χνούδι και στη βάση του λαιμού σχηματίζεται χαρακτηριστικό περιλαίμιο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130476"
  },
  "Haematopus ostralegus": {
    "text": "Γεροδεμένο παρυδάτιο με μαύρο κεφάλι και ράχη, καθαρά λευκή κοιλιά, μακρύ έντονο πορτοκαλοκόκκινο ράμφος και ροζέ πόδια. Στην πτήση ξεχωρίζει η φαρδιά λευκή ζώνη των φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130573"
  },
  "Haliaeetus albicilla": {
    "text": "Πολύ μεγάλος αετός με πλατιές σχεδόν ορθογώνιες φτερούγες, ογκώδες κίτρινο ράμφος και κοντή σφηνοειδή ουρά, που στα ενήλικα είναι λευκή. Τα νεαρά είναι σκούρα χωρίς την καθαρή λευκή ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130470"
  },
  "Hieraaetus pennatus": {
    "text": "Μικρόσωμος αετός με σχετικά μακριά ουρά. Εμφανίζει ανοιχτόχρωμη μορφή με υπόλευκο σώμα και έντονα σκούρα φτερά πτήσης, αλλά και σκούρα μορφή με καστανό κάτω μέρος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130502"
  },
  "Himantopus himantopus": {
    "text": "Λεπτό, ασπρόμαυρο παρυδάτιο με εξαιρετικά μακριά κόκκινα έως ροζ πόδια και λεπτό ίσιο μαύρο ράμφος. Η έκταση του μαύρου φτερώματος στο κεφάλι και στη ράχη ποικίλλει ανά ηλικία και φύλο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130575"
  },
  "Hyla arborea": {
    "text": "Μικρός βάτραχος, συνήθως ζωηρά πράσινος, με σκούρα πλευρική λωρίδα που χωρίζει τη λευκωπή κοιλιά από τη ράχη. Οι στρογγυλεμένοι κολλητικοί δίσκοι στα δάχτυλα τον βοηθούν να σκαρφαλώνει στη βλάστηση.",
    "source": "https://www.herpetofauna.gr/species/hyla-arborea/"
  },
  "Ixobrychus minutus": {
    "text": "Πολύ μικρός ερωδιός με κοντό σώμα και μακρύ, λεπτό ράμφος. Το αρσενικό έχει σκούρα ράχη και κορώνα σε αντίθεση με ανοιχτές μεγάλες κηλίδες στις φτερούγες· το θηλυκό είναι περισσότερο καστανό και ραβδωτό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130373"
  },
  "Jynx torquilla": {
    "text": "Ασυνήθιστος δρυοκολάπτης με καστανόγκριζο φτέρωμα, πυκνά σκούρα σχέδια που θυμίζουν φλοιό, λεπτές εγκάρσιες ραβδώσεις στην κοιλιά και μακριά ραβδωτή ουρά. Δεν έχει τις έντονες χρωματικές κηλίδες άλλων δρυοκολαπτών.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130772"
  },
  "Lacerta viridis": {
    "text": "Στιβαρή σαύρα με ζωηρά πράσινο σώμα, μικρά σκούρα στίγματα και μακριά ουρά. Στα αρσενικά ο λαιμός μπορεί να γίνεται έντονα γαλάζιος κατά την αναπαραγωγική περίοδο· τα θηλυκά έχουν μεγαλύτερη χρωματική ποικιλία.",
    "source": "https://www.herpetofauna.gr/species/lacerta-viridis/"
  },
  "Lanius collurio": {
    "text": "Μικρό αρπακτικόμορφο στρουθιόμορφο με γαμψή άκρη ράμφους. Το αρσενικό έχει γκρίζο κεφάλι, μαύρη μάσκα και κοκκινοκάστανη ράχη, ενώ το θηλυκό είναι καστανό με λεπτές ραβδώσεις στο κάτω μέρος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130971"
  },
  "Lanius nubicus": {
    "text": "Μικρός αετομάχος με μακριά ουρά, μαύρη ράχη, λευκή περιοχή στο μέτωπο και στους ώμους και μαύρη μάσκα στο μάτι. Τα πλευρά συχνά έχουν κιτρινοπορτοκαλί απόχρωση, ιδιαίτερα στα αρσενικά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130976"
  },
  "Lanius senator": {
    "text": "Αετομάχος με ασπρόμαυρη ράχη και φτερούγες, ανοιχτή κοιλιά και χαρακτηριστική καστανοκόκκινη κορυφή κεφαλιού. Οι ενήλικες έχουν σκούρα μάσκα στο μάτι ενώ τα νεαρά είναι πιο καστανά και ραβδωτά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130975"
  },
  "Lepus europaeus": {
    "text": "Λεπτόσωμο λαγόμορφο με πολύ μακριά πίσω πόδια, μεγάλα αυτιά με μαύρες άκρες και κιτρινοκάστανο έως γκριζωπό τρίχωμα. Η κοιλιά είναι ανοιχτόχρωμη και η πάνω πλευρά της ουράς σκούρα.",
    "source": "https://ksellas.gr/european-hare-lepus-europaeus/"
  },
  "Lissotriton vulgaris": {
    "text": "Μικρός, λεπτός τρίτωνας με καστανή ή ελαιώδη ράχη και πορτοκαλοκίτρινη κοιλιά. Τα αναπαραγωγικά αρσενικά εμφανίζουν λοφίο και σκούρα στρογγυλά στίγματα. Η ακριβής διάκριση των συγγενικών ειδών απαιτεί ειδική εξέταση.",
    "source": "https://www.herpetofauna.gr/species/lissotriton-vulgaris/"
  },
  "Lutra lutra": {
    "text": "Ημιυδρόβιο θηλαστικό με μακρύ, υδροδυναμικό σώμα, καστανό πυκνό τρίχωμα και ανοιχτότερο λαιμό. Έχει μικρά αυτιά, μεμβράνες στα πέλματα και δυνατή, κωνική ουρά.",
    "source": "https://academic.oup.com/mspecies/article/48/940/109/2751079"
  },
  "Lymnocryptes minimus": {
    "text": "Πολύ μικρό μπεκατσίνι με σχετικά κοντό ίσιο ράμφος, υπόξανθες γραμμές στη σκούρα ράχη και μεταλλική πράσινη ή πορφυρή λάμψη. Συχνά κινείται με χαρακτηριστικό ρυθμικό λίκνισμα του σώματος.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/jack-snipe"
  },
  "Lynx lynx": {
    "text": "Μεγάλη αγριόγατα με μακριά πόδια, στικτό καστανό ή γκριζωπό τρίχωμα και κοντή ουρά με μαύρη άκρη. Ξεχωρίζει από τις μαύρες τούφες στα αυτιά και τις μακριές τρίχες στα μάγουλα.",
    "source": "https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/lynx"
  },
  "Lyrurus tetrix": {
    "text": "Το αρσενικό είναι γυαλιστερά μαύρο με έντονα κόκκινα φρύδια, λευκή ζώνη στις φτερούγες και χαρακτηριστική ουρά σαν λύρα. Το θηλυκό έχει καφεκόκκινο, ραβδωτό φτέρωμα και λιγότερο έντονη διχαλωτή ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130527"
  },
  "Malpolon monspessulanus": {
    "text": "Μεγάλο, λεπτό φίδι με έντονη υπερόφρυα προεξοχή, που δίνει χαρακτηριστική «αυστηρή» όψη. Τα ενήλικα είναι συχνά ελαιοκάστανα, ενώ τα νεαρά έχουν περισσότερες κηλίδες. Στην Ελλάδα το σύμπλεγμα έχει ταξινομικά αναθεωρηθεί.",
    "source": "https://reptile-database.reptarium.cz/Malpolon/monspessulanus"
  },
  "Mareca penelope": {
    "text": "Πάπια με κοντό ράμφος και στρογγυλό κεφάλι. Το αρσενικό έχει κοκκινοκάστανο κεφάλι με κρεμ μέτωπο, ροζ στήθος και γκριζωπό σώμα· το θηλυκό είναι καστανό με σχετικά κοντό γκριζωπό ράμφος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130422"
  },
  "Mareca strepera": {
    "text": "Μεσαία πάπια με διακριτικό φτέρωμα. Το αρσενικό έχει λεπτοσχεδιασμένο γκρίζο σώμα, σκούρα περιοχή στην ουρά και καστανή κηλίδα στη φτερούγα. Η λευκή κηλίδα στη φτερούγα είναι χρήσιμο γνώρισμα και στα δύο φύλα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130423"
  },
  "Martes foina": {
    "text": "Μικρό σαρκοφάγο με επίμηκες σώμα, καστανόγκριζο τρίχωμα και πλούσια ουρά. Η χαρακτηριστική λευκή κηλίδα στον λαιμό συχνά διχάζεται και επεκτείνεται προς τα μπροστινά πόδια.",
    "source": "https://ksellas.gr/petrokounavo-martes-foina/"
  },
  "Mauremys rivulata": {
    "text": "Νεροχελώνα με σχετικά πεπλατυσμένο ελαιοκάστανο κέλυφος και πολλές λεπτές κιτρινωπές γραμμές στο κεφάλι και στον λαιμό. Τα πόδια της έχουν μεμβράνες ανάμεσα στα δάχτυλα.",
    "source": "https://www.herpetofauna.gr/species/mauremys-rivulata/"
  },
  "Mediodactylus kotschyi": {
    "text": "Μικρό γκέκο με γκριζοκάστανο, κοκκώδες δέρμα και ακανόνιστες σκούρες εγκάρσιες ζώνες. Έχει λεπτά καμπυλωτά δάχτυλα χωρίς τους μεγάλους κολλητικούς δίσκους άλλων γκέκο.",
    "source": "https://www.herpetofauna.gr/species/mediodactylus-kotschyi/"
  },
  "Melanocorypha calandra": {
    "text": "Μεγάλη σταρήθρα με στιβαρό ράμφος, καστανή ραβδωτή ράχη και χαρακτηριστικές μεγάλες σκούρες κηλίδες στα πλάγια του στήθους. Στην πτήση ξεχωρίζουν οι σκούρες κάτω επιφάνειες και το λευκό πίσω χείλος των φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130791"
  },
  "Meles meles": {
    "text": "Στιβαρό θηλαστικό με γκριζωπή ράχη, μαύρα πόδια και χαρακτηριστικό λευκό κεφάλι με δύο σκούρες λωρίδες που περνούν από τα μάτια. Έχει κοντόχοντρα άκρα και ανεπτυγμένα νύχια για σκάψιμο.",
    "source": "https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/mammals/badger"
  },
  "Mergus serrator": {
    "text": "Λεπτόσωμη καταδυόμενη πάπια με λεπτό κόκκινο, οδοντωτό ράμφος και ανακατεμένο λοφίο. Το αρσενικό έχει σκούρο πράσινο κεφάλι, λευκό περιλαίμιο και καστανοκόκκινο στήθος· το θηλυκό γκριζωπό σώμα και καφέ κεφάλι.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130456"
  },
  "Merops apiaster": {
    "text": "Λεπτό, πολύχρωμο πτηνό με κεφαλή και ράχη σε καστανοκόκκινους και χρυσούς τόνους, ζωηρό κίτρινο λαιμό, τιρκουάζ κοιλιά και μαύρη λωρίδα στο μάτι. Το μακρύ ράμφος καμπυλώνει ελαφρά προς τα κάτω.",
    "source": "https://thebdi.org/2024/07/29/european-bee-eater-merops-apiaster/"
  },
  "Microcarbo pygmaeus": {
    "text": "Μικρόσωμος κορμοράνος με σχετικά κοντό ράμφος, μακριά ουρά και σκούρο καστανόμαυρο φτέρωμα. Την άνοιξη τα ενήλικα μπορεί να εμφανίζουν λεπτά λευκά φτερά σαν μικρές κουκκίδες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130363"
  },
  "Milvus migrans": {
    "text": "Μεσαίο καστανό αρπακτικό με μακριές φτερούγες και ελαφρά διχαλωτή ουρά. Το κεφάλι μπορεί να είναι ανοιχτό γκριζωπό, ενώ τα φτερά πτήσης εμφανίζονται πιο σκούρα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?epi=207&id=130467"
  },
  "Milvus milvus": {
    "text": "Κομψό αρπακτικό με καστανοκόκκινο σώμα, ανοιχτό γκρι κεφάλι και πολύ μακριά, βαθιά διχαλωτή κοκκινωπή ουρά. Στην κάτω επιφάνεια των φτερούγων φαίνονται μεγάλες λευκές περιοχές.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130468"
  },
  "Mustela nivalis": {
    "text": "Πολύ μικρό, λεπτό σαρκοφάγο με καστανή ράχη, λευκή κοιλιά, κοντά πόδια και σχετικά κοντή ουρά χωρίς μαύρη άκρη. Ο χειμερινός χρωματισμός ποικίλλει ανά περιοχή.",
    "source": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/weasel"
  },
  "Mustela putorius": {
    "text": "Επίμηκες σαρκοφάγο με σκούρο καστανό τρίχωμα και πιο ανοιχτό υπόστρωμα. Το πρόσωπο συχνά έχει ανοιχτόχρωμες περιοχές γύρω από τα μάτια, το ρύγχος και τα αυτιά, που σχηματίζουν χαρακτηριστική μάσκα.",
    "source": "https://secem.es/mamiferos/atlas/mustela-putorius"
  },
  "Natrix natrix": {
    "text": "Φίδι με γκριζοπράσινο ή καστανό σώμα, συχνά με σκούρες κηλίδες. Πολλά άτομα έχουν ανοιχτόχρωμες κηλίδες στον αυχένα σαν κολάρο, οι οποίες ενδέχεται να εξασθενούν με την ηλικία.",
    "source": "https://www.herpetofauna.gr/species/natrix-natrix/"
  },
  "Natrix tessellata": {
    "text": "Υδρόβιο φίδι με ελαιοκάστανο ή γκρι σώμα, συχνά με σκούρες τετράγωνες κηλίδες σε διάταξη σκακιέρας. Το κεφάλι είναι σχετικά στενό και το χαρακτηριστικό κολάρο του νερόφιδου συνήθως απουσιάζει.",
    "source": "https://www.herpetofauna.gr/species/natrix-tessellata/"
  },
  "Neophron percnopterus": {
    "text": "Μικρότερος γύπας με λευκό φτέρωμα, μαύρα ερετικά φτερά, σφηνοειδή ουρά και κίτρινο γυμνό πρόσωπο. Τα νεαρά είναι κυρίως σκούρα καστανά και αποκτούν το λευκό φτέρωμα σταδιακά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130474"
  },
  "Netta rufina": {
    "text": "Καταδυόμενη πάπια με σχετικά μεγάλο στρογγυλό κεφάλι. Το αρσενικό έχει έντονο πορτοκαλοκόκκινο κεφάλι, κόκκινο ράμφος, μαύρο στήθος και λευκά πλευρά. Το θηλυκό είναι καστανό με ανοιχτά μάγουλα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=130432"
  },
  "Nucifraga caryocatactes": {
    "text": "Κορακοειδές με σοκολατί φτέρωμα γεμάτο λευκές κηλίδες, συμπαγή σκούρα φτερά και λευκή τελική ζώνη στην ουρά. Έχει ισχυρό μακρύ ράμφος και σχετικά κοντή ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130987"
  },
  "Numenius arquata": {
    "text": "Μεγάλο παρυδάτιο με μακριά πόδια και εντυπωσιακό, πολύ μακρύ ράμφος κυρτό προς τα κάτω. Το φτέρωμα είναι γκριζοκάστανο με λεπτές σκούρες γραμμές, και σε πτήση φαίνεται η λευκή περιοχή της ράχης.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130623"
  },
  "Nycticorax nycticorax": {
    "text": "Κοντόχοντρος ερωδιός με μαύρη κορώνα και ράχη, γκρίζες φτερούγες, λευκωπή κοιλιά και κόκκινα μάτια. Τα νεαρά είναι καστανά με λευκά στίγματα και διαφέρουν αισθητά από τα ενήλικα.",
    "source": "https://bris.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=112183"
  },
  "Oriolus oriolus": {
    "text": "Το αρσενικό είναι έντονα κίτρινο με μαύρες φτερούγες και σκούρα μάσκα στο μάτι. Τα θηλυκά και τα νεαρά έχουν περισσότερο πρασινοκίτρινη ράχη και ανοιχτό κάτω μέρος με λεπτές ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130968"
  },
  "Oryctolagus cuniculus": {
    "text": "Μικρό λαγόμορφο με γκριζοκάστανο τρίχωμα, κοντύτερα αυτιά και μικρότερο σώμα από τον λαγό. Η κοντή ουρά είναι λευκή στην κάτω πλευρά και τα πίσω πόδια είναι ισχυρά.",
    "source": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/rabbit"
  },
  "Otus scops": {
    "text": "Πολύ μικρή κουκουβάγια με κίτρινα μάτια, κοντές αλλά ευδιάκριτες τούφες στο κεφάλι και γκριζοκάστανο ή κοκκινωπό φτέρωμα με λεπτές μαύρες γραμμές, που θυμίζει φλοιό δέντρου.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130724"
  },
  "Ovis aries": {
    "text": "Η ευρωπαϊκή άγρια μορφή μουφλόν έχει καστανοκόκκινο τρίχωμα με ανοιχτόχρωμη κοιλιά. Τα ενήλικα αρσενικά εμφανίζουν συχνά λευκή κηλίδα στη ράχη και μεγάλα σπειροειδή κέρατα, ενώ τα θηλυκά είναι συνήθως πιο ομοιόμορφα καστανά.",
    "source": "https://www.mammalweb.org/en/learn-dropdown/learn-about-animals/179-european-mouflon"
  },
  "Pandion haliaetus": {
    "text": "Μεσαίο αρπακτικό που ξεχωρίζει από το λευκό κεφάλι με πλατιά σκούρα λωρίδα στο μάτι, καστανή ράχη και λευκή κοιλιά. Οι μακριές φτερούγες έχουν σκούρες κηλίδες στην άρθρωση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130505"
  },
  "Parus major": {
    "text": "Μεγαλόσωμη παπαδίτσα με μαύρο κεφάλι και λαιμό, λευκά μάγουλα, ελαιοπράσινη ράχη και κίτρινη κοιλιά με κεντρική μαύρη λωρίδα. Η λωρίδα είναι συνήθως πλατύτερη στα αρσενικά.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/great-tit/"
  },
  "Passer domesticus": {
    "text": "Το αρσενικό έχει γκρίζα κορώνα, καστανό αυχένα και χαρακτηριστικό μαύρο λαρύγγι, ενώ το θηλυκό είναι πιο ομοιόμορφο καστανό με ανοιχτόχρωμο φρύδι. Και τα δύο φέρουν καστανή ραβδωτή ράχη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131004"
  },
  "Passer hispaniolensis": {
    "text": "Σπουργίτι του οποίου το αρσενικό έχει καστανοκόκκινο κεφάλι, λευκά μάγουλα και εκτεταμένο μαύρο σχέδιο στο στήθος και στα πλευρά. Τα θηλυκά είναι καστανά και συχνά δύσκολα διακρίνονται από συγγενικά σπουργίτια.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=131005"
  },
  "Passer montanus": {
    "text": "Μικρό σπουργίτι με καστανοκόκκινη κορώνα, λευκά μάγουλα με μαύρη κηλίδα και μικρό μαύρο λαρύγγι. Τα δύο φύλα είναι παρόμοια, σε αντίθεση με τον σπιτοσπουργίτη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131006"
  },
  "Pelecanus crispus": {
    "text": "Μεγάλος πελεκάνος με ασημόγκριζο φτέρωμα και χαρακτηριστικά ανασηκωμένα, σγουρά φτερά στον αυχένα. Το ράμφος είναι μακρύ, με θύλακα που στα αναπαραγωγικά άτομα γίνεται έντονα πορτοκαλοκόκκινος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130367"
  },
  "Pelecanus onocrotalus": {
    "text": "Πολύ μεγάλο υδρόβιο πτηνό με λευκό, συχνά ρόδινο φτέρωμα, μαύρα ερετικά φτερά και μεγάλο ράμφος με κιτρινωπό θύλακα. Έχει γυμνό δέρμα γύρω από τα μάτια και κοντά, στιβαρά πόδια.",
    "source": "https://bris.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=112179"
  },
  "Pelobates syriacus": {
    "text": "Στρογγυλόσωμο αμφίβιο με λείο σχετικά δέρμα, ανοιχτό γκρι ή καστανό υπόβαθρο και ακανόνιστες πράσινες ή καστανές κηλίδες. Έχει κατακόρυφες κόρες και σκληρές προεξοχές στα πίσω πόδια για σκάψιμο.",
    "source": "https://www.herpetofauna.gr/species/pelobates-syriacus/"
  },
  "Pelophylax ridibundus": {
    "text": "Μεγάλος υδρόβιος βάτραχος με δυνατά πίσω πόδια, πρασινοκάστανη ή ελαιώδη ράχη και σκούρα στίγματα. Συχνά εμφανίζει ανοιχτόχρωμη γραμμή στη μέση της ράχης. Τα αρσενικά έχουν πλευρικούς φωνητικούς σάκους.",
    "source": "https://www.herpetofauna.gr/species/pelophylax-ridibundus/"
  },
  "Perdix perdix": {
    "text": "Στρογγυλόσωμη πέρδικα με γκρίζο στήθος, πορτοκαλοκάστανο πρόσωπο και καστανή ραβδωτή ράχη. Στην κοιλιά των αρσενικών συνήθως διακρίνεται σκούρα πεταλοειδής κηλίδα, που είναι λιγότερο εμφανής στα θηλυκά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130535"
  },
  "Periparus ater": {
    "text": "Μικρή παπαδίτσα με μαύρο κεφάλι, λευκά μάγουλα και χαρακτηριστική λευκή κηλίδα στον αυχένα. Η ράχη είναι γκριζοπράσινη και συχνά διακρίνονται δύο ανοιχτές ζώνες στις φτερούγες.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/coal-tit"
  },
  "Pernis apivorus": {
    "text": "Μεσαίο αρπακτικό με μικρό, σχετικά προτεταμένο κεφάλι, μακριά ουρά και μεταβλητό καστανό ή ανοιχτό φτέρωμα. Οι ενήλικες συχνά έχουν ευδιάκριτες εγκάρσιες ζώνες στην ουρά και τις κάτω επιφάνειες των φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130463"
  },
  "Phalacrocorax aristotelis": {
    "text": "Λεπτόσωμος θαλασσοκόρακας με σκούρο, πρασινωπό μεταλλικό φτέρωμα και λεπτό ράμφος. Στην αναπαραγωγική περίοδο αποκτά μικρό ανασηκωμένο λοφίο στο μέτωπο. Τα νεαρά είναι πιο καστανά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130362"
  },
  "Phalacrocorax carbo": {
    "text": "Μεγάλο καταδυόμενο πτηνό με μακρύ λαιμό, σκούρο φτέρωμα, καμπυλωτή άκρη ράμφους και κιτρινωπή γυμνή περιοχή γύρω από τη βάση του. Τα αναπαραγωγικά ενήλικα συχνά έχουν λευκή κηλίδα στον μηρό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130361"
  },
  "Phasianus colchicus": {
    "text": "Το αρσενικό είναι πολύχρωμο, με μεταλλικό πράσινο κεφάλι, κόκκινο γυμνό δέρμα γύρω από τα μάτια και χαλκοκάστανο σώμα. Το θηλυκό είναι ανοιχτό καστανό και καμουφλαρισμένο. Και τα δύο έχουν μακριά ουρά.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130539"
  },
  "Phoenicopterus roseus": {
    "text": "Πολύ ψηλό υδρόβιο πτηνό με μακρύ λαιμό, ροζ πόδια και λευκορόδινο φτέρωμα. Το έντονα κυρτό ράμφος έχει μαύρη άκρη και οι ανοιχτές φτερούγες αποκαλύπτουν κόκκινες και μαύρες περιοχές.",
    "source": "https://www.lpo.fr/decouvrir-la-nature/fiches-especes/fiches-especes/oiseaux/flamant-rose"
  },
  "Pica pica": {
    "text": "Ευδιάκριτο ασπρόμαυρο κορακοειδές με πολύ μακριά ουρά. Έχει λευκή κοιλιά και λευκές περιοχές στις φτερούγες, ενώ τα σκούρα φτερά εμφανίζουν πράσινες, μπλε και πορφυρές μεταλλικές ανταύγειες στο φως.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130985"
  },
  "Picoides tridactylus": {
    "text": "Δρυοκολάπτης με ασπρόμαυρο φτέρωμα, σκούρες ραβδώσεις στα πλευρά και ανοιχτό σχέδιο στη ράχη. Το αρσενικό έχει κίτρινη κηλίδα στην κορυφή του κεφαλιού, ενώ το θηλυκό δεν έχει. Φέρει τρία δάχτυλα σε κάθε πόδι.",
    "source": "https://www.birdsinbulgaria.org/birds.php?l=en&semeystvo=39&type=bird&vid=238"
  },
  "Picus canus": {
    "text": "Πράσινος δρυοκολάπτης με γκρι κεφάλι και στενή μαύρη λωρίδα στα μάγουλα, χωρίς την εκτεταμένη μαύρη μάσκα του πράσινου δρυοκολάπτη. Το αρσενικό έχει μικρή κόκκινη κηλίδα στο μέτωπο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=130774"
  },
  "Picus viridis": {
    "text": "Μεγάλος δρυοκολάπτης με πράσινη ράχη, κίτρινο ουροπύγιο και κόκκινη κορώνα. Η σκούρα περιοχή γύρω από τα μάτια είναι χαρακτηριστική, ενώ η λωρίδα στο μάγουλο του αρσενικού περιλαμβάνει κόκκινο χρώμα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130775"
  },
  "Platalea leucorodia": {
    "text": "Μεγάλο λευκό παρυδάτιο με μαύρα πόδια και χαρακτηριστικό μακρύ, επίπεδο ράμφος που πλαταίνει σαν κουτάλι. Στην αναπαραγωγική περίοδο τα ενήλικα αναπτύσσουν λοφίο και κιτρινωπή απόχρωση στον λαιμό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130394"
  },
  "Platyceps najadum": {
    "text": "Πολύ λεπτό και γρήγορο φίδι με μακριά ουρά, ελαιοκάστανη ή γκριζωπή ράχη και χαρακτηριστικές στρογγυλές σκούρες κηλίδες στα πλάγια του μπροστινού τμήματος του σώματος.",
    "source": "https://reptile-database.reptarium.cz/Platyceps/najadum"
  },
  "Plegadis falcinellus": {
    "text": "Λεπτό παρυδάτιο πτηνό με μακριά πόδια και μακρύ ράμφος κυρτό προς τα κάτω. Τα ενήλικα έχουν βαθυκάστανο έως πορφυρό φτέρωμα με πράσινες και χάλκινες μεταλλικές ανταύγειες στις φτερούγες.",
    "source": "https://www.allaboutbirds.org/guide/Glossy_Ibis/overview"
  },
  "Podarcis erhardii": {
    "text": "Μικρή, ευκίνητη σαύρα με μακριά ουρά και χρωματισμό που ποικίλλει ανάλογα με τον νησιωτικό πληθυσμό. Συχνά έχει καστανή ή πράσινη ράχη, σκούρα στίγματα και πλευρικές γραμμές.",
    "source": "https://www.herpetofauna.gr/species/podarcis-erhardii/"
  },
  "Podiceps cristatus": {
    "text": "Κομψό, μακρύλαιμο καταδυόμενο πτηνό. Τα αναπαραγωγικά ενήλικα έχουν διπλό σκούρο λοφίο και πλατύ καστανοκόκκινο περιλαίμιο με μαύρο περίγραμμα. Τον χειμώνα κυριαρχούν το λευκό πρόσωπο και η σκούρα κορώνα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130333"
  },
  "Pseudopus apodus": {
    "text": "Άποδη σαύρα, με μακρύ κυλινδρικό σώμα και συνήθως καστανό ή χάλκινο χρώμα. Διακρίνεται από φίδια χάρη στα κινητά βλέφαρα, τα εξωτερικά ανοίγματα των αυτιών και την πλευρική πτυχή του σώματος.",
    "source": "https://www.herpetofauna.gr/species/pseudopus-apodus/"
  },
  "Pyrrhocorax graculus": {
    "text": "Ορεινό κορακοειδές με γυαλιστερό μαύρο φτέρωμα, κοντύτερο ζωηρό κίτρινο ράμφος και κόκκινα πόδια. Συχνά κινείται σε σμήνη και πετά με μεγάλη ευελιξία πάνω από βράχους.",
    "source": "https://biodiversite.ecrins-parcnational.fr/espece/4485"
  },
  "Pyrrhocorax pyrrhocorax": {
    "text": "Μαύρο ορεινό κορακοειδές με λεπτό, μακρύ, κυρτό κόκκινο ράμφος και κόκκινα πόδια. Οι πλατιές φτερούγες εμφανίζουν διακριτά άκρα φτερών όταν πετά.",
    "source": "https://www.bto.org/learn/about-birds/birdfacts/chough"
  },
  "Rallus aquaticus": {
    "text": "Κρυπτικό υδρόβιο πτηνό με λεπτό σώμα, καστανή ραβδωτή ράχη, γκριζογάλαζο πρόσωπο και στήθος και ασπρόμαυρες ραβδώσεις στα πλευρά. Το σχετικά μακρύ ράμφος είναι κοκκινωπό.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/water-rail/"
  },
  "Rana dalmatina": {
    "text": "Καστανός βάτραχος με μυτερό ρύγχος, σκούρα κηλίδα πίσω από τα μάτια και ιδιαίτερα μακριά πίσω πόδια. Η κοιλιά είναι συνήθως ανοιχτή και ο λαιμός σχετικά καθαρός από στίγματα.",
    "source": "https://www.herpetofauna.gr/species/rana-dalmatina/"
  },
  "Rana graeca": {
    "text": "Βάτραχος με γκριζοκάστανη ράχη, σκούρα περιοχή γύρω από το τύμπανο και συχνά σκουρόχρωμο λαιμό με ανοιχτόχρωμη κεντρική γραμμή. Συνδέεται με δροσερά ρέματα και ορεινές υγρές θέσεις.",
    "source": "https://www.herpetofauna.gr/species/rana-graeca/"
  },
  "Rana temporaria": {
    "text": "Σχετικά στιβαρός καστανός βάτραχος με αμβλύ ρύγχος, σκούρα μάσκα πίσω από το μάτι και εγκάρσιες ραβδώσεις στα πίσω πόδια. Ο χρωματισμός ποικίλλει από γκρι έως κοκκινοκάστανο.",
    "source": "https://www.herpetofauna.gr/species/rana-temporaria/"
  },
  "Recurvirostra avosetta": {
    "text": "Κομψό παρυδάτιο με ασπρόμαυρο φτέρωμα, μακριά γκριζογάλαζα πόδια και λεπτό μαύρο ράμφος που καμπυλώνει έντονα προς τα πάνω. Το μαύρο καλύπτει το κεφάλι και σχηματίζει ζώνες στις φτερούγες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130577"
  },
  "Rupicapra rupicapra": {
    "text": "Ορεινό οπληφόρο με ευκίνητο σώμα, καστανό καλοκαιρινό τρίχωμα που σκουραίνει τον χειμώνα και ανοιχτόχρωμο πρόσωπο με μαύρες πλευρικές λωρίδες. Και τα δύο φύλα έχουν λεπτά κέρατα με γυριστές άκρες.",
    "source": "https://www.animaldiversity.org/accounts/Rupicapra_rupicapra/"
  },
  "Salamandra salamandra": {
    "text": "Ευδιάκριτη σαλαμάνδρα με γυαλιστερό μαύρο σώμα και έντονες κίτρινες κηλίδες ή λωρίδες, διαφορετικές σε κάθε άτομο. Έχει κοντά πόδια και μακριά κυλινδρική ουρά.",
    "source": "https://www.herpetofauna.gr/species/salamandra-salamandra/"
  },
  "Sciurus vulgaris": {
    "text": "Μικρό δενδρόβιο τρωκτικό με μεγάλη φουντωτή ουρά, λευκωπή κοιλιά και τρίχωμα από κοκκινοκάστανο έως πολύ σκούρο καστανό. Τον χειμώνα συχνά σχηματίζει ευδιάκριτες τούφες στις άκρες των αυτιών.",
    "source": "https://naturblick.museumfuernaturkunde.berlin/species/portrait/645?lang=en"
  },
  "Scolopax rusticola": {
    "text": "Στρογγυλόσωμο παρυδάτιο δασικών περιοχών με πολύ μακρύ, ίσιο ράμφος, μεγάλα μάτια ψηλά στο κεφάλι και καστανό, μαύρο και υπόξανθο καμουφλάζ. Φέρει εγκάρσιες σκούρες ταινίες στην κορυφή του κεφαλιού.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130617"
  },
  "Sitta europaea": {
    "text": "Μικρό, γεροδεμένο πτηνό με γαλαζόγκριζη ράχη, μαύρη λωρίδα στο μάτι και υπόξανθη κοιλιά με συχνά θερμότερα πλευρά. Σκαρφαλώνει σε κορμούς ακόμη και με το κεφάλι προς τα κάτω.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130955"
  },
  "Spatula clypeata": {
    "text": "Πάπια που αναγνωρίζεται από το μεγάλο, πλατύ ράμφος σαν σπάτουλα. Το αρσενικό εμφανίζει πράσινο κεφάλι, λευκό στήθος και καστανοκόκκινα πλευρά· το θηλυκό είναι καστανό με το ίδιο χαρακτηριστικό σχήμα ράμφους.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130428"
  },
  "Spatula querquedula": {
    "text": "Μικρή πάπια με χαρακτηριστικό πλατύ, καμπύλο λευκό φρύδι στο αρσενικό, καστανό κεφάλι και γκρίζες φτερούγες. Το θηλυκό έχει καστανό καμουφλάζ και ανοιχτές και σκούρες γραμμές στο πρόσωπο.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130427"
  },
  "Spinus spinus": {
    "text": "Μικρό σποροφάγο με κιτρινοπράσινο ραβδωτό φτέρωμα και έντονες κίτρινες ζώνες στις φτερούγες και την ουρά. Το αρσενικό έχει μαύρη κορώνα και συχνά μαύρη κηλίδα κάτω από το ράμφος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=131026"
  },
  "Streptopelia decaocto": {
    "text": "Λεπτό περιστεροειδές με σχεδόν ομοιόμορφο ανοιχτό μπεζ-γκρι φτέρωμα και χαρακτηριστικό λεπτό μαύρο ημικυκλικό περιλαίμιο στον αυχένα. Η ουρά είναι μακριά με εκτεταμένες λευκές άκρες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=130705"
  },
  "Streptopelia turtur": {
    "text": "Μικρό περιστέρι με γκρίζο κεφάλι, ροζέ στήθος και κοκκινοκάστανα φτερά στη ράχη, με σκούρα κέντρα σαν λέπια. Στα πλάγια του λαιμού των ενηλίκων υπάρχουν ασπρόμαυρες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130706"
  },
  "Strix aluco": {
    "text": "Στιβαρή κουκουβάγια με στρογγυλό κεφάλι χωρίς τούφες και μεγάλα, σκούρα μάτια. Εμφανίζεται σε γκριζωπές και κοκκινοκάστανες μορφές, με μικτές σκούρες επιμήκεις και εγκάρσιες ραβδώσεις.",
    "source": "https://bris.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?cat=TAB_DESCRIPTION&id=112405"
  },
  "Sturnus vulgaris": {
    "text": "Μεσαίο πτηνό με κοντή ουρά και μυτερές φτερούγες. Το μαύρο φτέρωμα έχει πράσινες και πορφυρές μεταλλικές ανταύγειες, με εκτεταμένες ανοιχτόχρωμες κουκκίδες τον χειμώνα. Το ράμφος γίνεται κίτρινο κατά την αναπαραγωγή.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130999"
  },
  "Sus scrofa": {
    "text": "Στιβαρό οπληφόρο με μακρύ ρύγχος, χοντρό σκούρο τρίχωμα και κοντά, δυνατά πόδια. Τα ενήλικα αρσενικά συχνά έχουν εμφανείς χαυλιόδοντες, ενώ τα μικρά έχουν ανοιχτές επιμήκεις λωρίδες.",
    "source": "https://thiropedia.gr/wp-content/uploads/2015/03/Sus-scrofa.pdf#page=1"
  },
  "Sylvia atricapilla": {
    "text": "Μικρό γκριζωπό πτηνό με διακριτικό φυλετικό διμορφισμό: το αρσενικό έχει μαύρη κορώνα, το θηλυκό κοκκινωπή καστανή. Το κάτω μέρος είναι ανοιχτότερο από τη ράχη.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/blackcap/"
  },
  "Sylvia melanocephala": {
    "text": "Μικρό μεσογειακό πτηνό με μακριά ουρά και χαρακτηριστικό κόκκινο δακτύλιο γύρω από το μάτι. Το αρσενικό έχει μαύρο κεφάλι και λευκό λαιμό, ενώ το θηλυκό έχει γκρίζο κεφάλι και καστανότερο σώμα.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130908"
  },
  "Tachybaptus ruficollis": {
    "text": "Πολύ μικρό καταδυόμενο πτηνό με στρογγυλό σώμα, κοντό λαιμό και κοντό ράμφος. Στην αναπαραγωγική περίοδο έχει καστανοκόκκινο λαιμό και κιτρινοπράσινη κηλίδα στη βάση του ράμφους, ενώ τον χειμώνα είναι πιο ανοιχτό καστανό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130331"
  },
  "Tadorna tadorna": {
    "text": "Μεγάλη, χηνόμορφη πάπια με λευκό σώμα, σκούρο πρασινόμαυρο κεφάλι και πλατιά καστανοκόκκινη ζώνη στο στήθος. Το ράμφος και τα πόδια είναι κοκκινωπά· τα αρσενικά συχνά έχουν εξόγκωμα στη βάση του ράμφους.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130420"
  },
  "Testudo graeca": {
    "text": "Χερσαία χελώνα με κυρτό καβούκι σε κίτρινες και καστανές αποχρώσεις, συνήθως με σκούρες κηλίδες. Φέρει χαρακτηριστικές κεράτινες προεξοχές στους μηρούς, μία σε κάθε πίσω πόδι.",
    "source": "https://www.herpetofauna.gr/species/testudo-graeca/"
  },
  "Testudo hermanni": {
    "text": "Χερσαία χελώνα με θολωτό κιτρινοκάστανο καβούκι και έντονες μαύρες περιοχές. Χαρακτηριστικά είναι η κεράτινη απόληξη της ουράς και οι συχνά συνεχείς σκούρες ζώνες στο κάτω μέρος του κελύφους.",
    "source": "https://www.herpetofauna.gr/species/testudo-hermanni/"
  },
  "Testudo marginata": {
    "text": "Μεγάλη χερσαία χελώνα με επιμήκες, σκούρο καβούκι. Οι πίσω περιφερειακές πλάκες ανοίγουν προς τα έξω σαν φούστα, ιδιαίτερα ευδιάκριτη στα ενήλικα άτομα.",
    "source": "https://www.herpetofauna.gr/species/testudo-marginata/"
  },
  "Tetrao urogallus": {
    "text": "Πολύ μεγάλο δασόβιο ορνιθόμορφο. Το αρσενικό έχει σκούρο γκριζόμαυρο φτέρωμα, πρασινωπή μεταλλική λάμψη στο στήθος, καφέ φτερούγες και κόκκινο γυμνό δέρμα πάνω από τα μάτια· το θηλυκό είναι καστανό με έντονες ραβδώσεις.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130528"
  },
  "Tetrastes bonasia": {
    "text": "Μικρή δασόκοτα με γκριζοκάστανο, πυκνά ραβδωτό φτέρωμα που προσφέρει καμουφλάζ. Έχει μικρό λοφίο και λευκές περιοχές στον λαιμό, με χαρακτηριστικό μαύρο λαρύγγι στο αρσενικό.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130522"
  },
  "Triturus cristatus": {
    "text": "Σκούρος, μεγαλόσωμος τρίτωνας με κοκκώδες δέρμα και πορτοκαλοκίτρινη κοιλιά με μαύρες κηλίδες. Τα αρσενικά στην αναπαραγωγική περίοδο φέρουν οδοντωτό ραχιαίο λοφίο. Οι ελληνικοί πληθυσμοί του συμπλέγματος έχουν ταξινομικά αναθεωρηθεί.",
    "source": "https://sac.jncc.gov.uk/species/S1166/"
  },
  "Turdus iliacus": {
    "text": "Μικρόσωμη τσίχλα με χαρακτηριστικό ανοιχτόχρωμο φρύδι, κοκκινωπά πλευρά και κάτω επιφάνειες φτερούγων, καστανή ράχη και υπόλευκο, στικτό στήθος.",
    "source": "https://www.rspb.org.uk/birds-and-wildlife/redwing"
  },
  "Turdus merula": {
    "text": "Το αρσενικό έχει κατάμαυρο φτέρωμα, κίτρινο έως πορτοκαλί ράμφος και αντίστοιχο δακτύλιο γύρω από το μάτι. Τα θηλυκά είναι καστανά, συχνά με ανοιχτότερο λαιμό και διακριτικές κηλίδες στο στήθος.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?id=130872"
  },
  "Turdus philomelos": {
    "text": "Μεσαίου μεγέθους τσίχλα με ζεστή καστανή ράχη, υπόξανθο στήθος και χαρακτηριστικές σκούρες κηλίδες που συχνά έχουν αιχμηρό σχήμα. Οι κάτω επιφάνειες των φτερούγων έχουν θερμή κιτρινοπορτοκαλί απόχρωση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130874"
  },
  "Turdus pilaris": {
    "text": "Μεγαλόσωμη τσίχλα με γκρίζο κεφάλι και ουροπύγιο, καστανοκόκκινη ράχη, σκούρα ουρά και υπόξανθο στήθος με μαύρες κηλίδες. Οι κάτω επιφάνειες των φτερούγων είναι ανοιχτές.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/nsr_taxon.php?epi=207&id=130873"
  },
  "Turdus torquatus": {
    "text": "Τσίχλα που θυμίζει κότσυφα, αλλά στο σκούρο σώμα ξεχωρίζει έντονη ανοιχτόχρωμη ημισεληνοειδής ζώνη στο στήθος. Τα φτερά της έχουν συχνά ανοιχτές απολήξεις που δίνουν λεπιδωτή όψη.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130871"
  },
  "Turdus viscivorus": {
    "text": "Μεγάλη τσίχλα με γκριζοκάστανη ράχη και πολύ ανοιχτό κάτω μέρος με μεγάλες, στρογγυλές σκούρες κηλίδες. Έχει σχετικά μακριά ουρά και λευκές κάτω επιφάνειες φτερούγων.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130876"
  },
  "Tyto alba": {
    "text": "Κουκουβάγια με χαρακτηριστικό ανοιχτόχρωμο καρδιόσχημο πρόσωπο και μεγάλα σκούρα μάτια. Η ράχη είναι χρυσοκάστανη με γκρι λεπτομέρειες και το κάτω μέρος συχνά σχεδόν λευκό, με ποικίλη στίξη.",
    "source": "https://www.nhm.ac.uk/discover/barn-owl-tyto-alba.html"
  },
  "Upupa epops": {
    "text": "Πτηνό με θερμό πορτοκαλοκάστανο σώμα, μακρύ κυρτό ράμφος και μεγάλο αναδιπλούμενο λοφίο με μαύρες άκρες. Οι φτερούγες και η ουρά έχουν πολύ έντονες ασπρόμαυρες ζώνες.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130768"
  },
  "Ursus arctos": {
    "text": "Μεγάλο, βαρύσωμο θηλαστικό με καστανό τρίχωμα πολλών αποχρώσεων, μικρά στρογγυλά αυτιά και έντονο μυώδες ύβωμα στους ώμους. Οι πλατιές πατούσες φέρουν ισχυρά, μη ανασυρόμενα νύχια.",
    "source": "https://www.fws.gov/species/brown-bear-ursus-arctos-arctos"
  },
  "Vanellus spinosus": {
    "text": "Παρυδάτιο με έντονη ασπρόμαυρη αντίθεση στο κεφάλι και το στήθος, καστανή ράχη και σκούρα φτερά πτήσης. Έχει σχετικά μακριά μαύρα πόδια και μυτερή κεράτινη προεξοχή στην άρθρωση της φτερούγας.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?id=130595"
  },
  "Vanellus vanellus": {
    "text": "Παρυδάτιο με μακριά λεπτή τούφα κεφαλιού, μεταλλική πράσινη ράχη και ασπρόμαυρο στήθος. Οι πλατιές στρογγυλεμένες φτερούγες και το εναλλασσόμενο ασπρόμαυρο σχέδιο είναι ευδιάκριτα στην πτήση.",
    "source": "https://birds-europe.linnaeus.naturalis.nl/linnaeus_ng/app/views/species/taxon.php?epi=207&id=130597"
  },
  "Vipera ammodytes": {
    "text": "Στιβαρό φίδι με ευδιάκριτη κεράτινη προεξοχή στην άκρη του ρύγχους και σκούρο τεθλασμένο σχέδιο κατά μήκος της ράχης. Ο βασικός χρωματισμός ποικίλλει από γκρι έως καστανός. Είναι δηλητηριώδες· παρατηρείται μόνο από απόσταση.",
    "source": "https://www.herpetofauna.gr/species/vipera-ammodytes/"
  },
  "Vormela peregusna": {
    "text": "Μικρό σαρκοφάγο με εντυπωσιακή κιτρινοκάστανη ράχη γεμάτη σκούρες ακανόνιστες κηλίδες, μαύρη κοιλιά και αντίθετο ασπρόμαυρο σχέδιο στο πρόσωπο. Η ουρά έχει πλούσιο τρίχωμα.",
    "source": "https://animaldiversity.org/accounts/Vormela_peregusna/"
  },
  "Vulpes vulpes": {
    "text": "Κυνοειδές με λεπτό ρύγχος, μεγάλα τριγωνικά αυτιά, κοκκινοκάστανο τρίχωμα και μακριά φουντωτή ουρά, συχνά με λευκή άκρη. Τα πόδια και η πίσω πλευρά των αυτιών είναι συνήθως πιο σκουρόχρωμα.",
    "source": "https://www.animaldiversity.org/accounts/Vulpes_vulpes/"
  },
  "Zamenis longissimus": {
    "text": "Επιμήκες, λεπτό φίδι με αρκετά ομοιόμορφο ελαιοκάστανο ή σκούρο καστανό σώμα και ανοιχτόχρωμη κοιλιά. Τα νεαρά έχουν συχνά κιτρινωπές κηλίδες στον αυχένα.",
    "source": "https://www.herpetofauna.gr/species/zamenis-longissimus/"
  }
});

export function fieldDescription(name) {
  return Object.hasOwn(fieldDescriptions, name) ? fieldDescriptions[name]
    : Object.hasOwn(fishProfiles, name) ? fishProfiles[name]
    : Object.hasOwn(coniferProfiles, name) ? coniferProfiles[name]
    : Object.hasOwn(broadleafProfiles, name) ? broadleafProfiles[name] : null;
}

