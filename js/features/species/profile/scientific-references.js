export const scientificContentVersion = '2026-12-01';

const birdScope = 'Βόρεια Αμερική · οδηγός Cornell';
const oakScope = 'Ευρώπη και δυτική Ασία · σύνθεση EUFORGEN';
const fungusScope = 'Βρετανία και Ιρλανδία · οδηγός First Nature';

function reference(name, author, url, scope) {
  return [name, author, url, scope];
}

const birdId = reference('House Sparrow Identification', 'Cornell Lab of Ornithology',
  'https://www.allaboutbirds.org/guide/House_Sparrow/id', birdScope);
const birdLife = reference('House Sparrow Life History', 'Cornell Lab of Ornithology',
  'https://www.allaboutbirds.org/guide/House_Sparrow/lifehistory', birdScope);
const oak = reference('Quercus robur – Pedunculate oak', 'European Forest Genetic Resources Programme (EUFORGEN)',
  'https://www.euforgen.org/species/quercus-robur', oakScope);
const fungus = reference('Boletus edulis, Cep, Penny Bun Bolete mushroom', 'First Nature',
  'https://www.first-nature.com/fungi/boletus-edulis.php', fungusScope);

const catalog = new Map([
  ['5231190', ['Passer domesticus', 'Animalia', {
    body: [birdId, 'Μικρόσωμο, συμπαγές πτηνό με κοντό, χοντρό ράμφος.', 'Ενδεικτικά γνωρίσματα πεδίου.'],
    dimensions: [birdId, 'Μήκος 15–17 cm και μάζα 27–30 g, σύμφωνα με τον οδηγό.', 'Εύρη αναφοράς του οδηγού, χωρίς τεκμηρίωση ελληνικού δείγματος.'],
    sexDifferences: [birdId, 'Το αρσενικό έχει γκρίζα κορυφή κεφαλιού και μαύρο λαιμό που εκτείνεται στο στήθος. Το θηλυκό είναι κυρίως καστανό με ραβδώσεις στη ράχη.', 'Η εμφάνιση του αρσενικού αλλάζει με την εποχή.'],
    diet: [birdLife, 'Τρέφεται κυρίως με σπόρους και δημητριακά. Στον οδηγό αναφέρεται και χορήγηση εντόμων στους νεοσσούς.', 'Η αναλογία των τροφών ποικίλλει με την εποχή και τη διαθεσιμότητα.'],
    habitat: [birdLife, 'Συνδέεται συχνά με οικισμούς, προάστια και αγροκτήματα.', 'Περιγραφή ενδιαιτήματος χωρίς συμπέρασμα για το επιλεγμένο σημείο.'],
    activity: [birdLife, 'Αναζητά συχνά τροφή στο έδαφος σε ομάδες.', 'Η παρατήρηση αφορά συμπεριφορά τροφοληψίας και δεν ορίζει ωράριο δραστηριότητας.'],
    reproduction: [birdLife, 'Φωλιάζει σε κοιλότητες κτιρίων ή άλλων κατασκευών και χρησιμοποιεί τεχνητές φωλιές.', 'Οι αναφερόμενες θέσεις φωλιάσματος είναι παραδείγματα.'],
    ecologicalRole: [birdLife, 'Στη Βόρεια Αμερική έχει καταγραφεί ανταγωνισμός με άλλα πτηνά για κοιλότητες φωλιάσματος.', 'Η πηγή εξετάζει εισαγμένους πληθυσμούς. Δεν γενικεύεται στην Ελλάδα.'],
  }]],
  ['2878688', ['Quercus robur', 'Plantae', {
    growthForm: [oak, 'Μεγάλο, μακρόβιο φυλλοβόλο δέντρο.', 'Η αναφορά περιγράφει τη μορφή ώριμων δέντρων.'],
    fruits: [oak, 'Παράγει βελανίδια, τα οποία διασπείρονται μεταξύ άλλων από πτηνά και θηλαστικά.', 'Η συμβολή κάθε ζώου στη διασπορά εξαρτάται από την περιοχή.'],
    habitat: [oak, 'Απαντά συχνά σε πεδινά και μικτά δάση.', 'Περιφερειακή σύνθεση και περιγραφή γενικού ενδιαιτήματος.'],
    requirements: [oak, 'Προτιμά γόνιμα εδάφη με επαρκή υγρασία και μπορεί να αναπτυχθεί σε ποικίλες συνθήκες.', 'Ποιοτική περιγραφή που δεν καθορίζει όρια υγρασίας ή γονιμότητας.'],
    relationships: [oak, 'Τα βελανίδια αποτελούν τροφή για πολλά πτηνά και θηλαστικά.', 'Η πηγή δεν ποσοτικοποιεί τη σχέση για την Ελλάδα.'],
  }]],
  ['5954958', ['Boletus edulis', 'Fungi', {
    fruitingBody: [fungus, 'Πίλος από κιτρινοκάστανος έως κοκκινοκάστανος και παχύς στύπος με λεπτή ανοιχτόχρωμη δικτύωση κυρίως προς την κορυφή.', 'Τα γνωρίσματα ποικίλλουν και δεν επαρκούν μόνα τους για ταυτοποίηση.'],
    hymenophore: [fungus, 'Στην κάτω πλευρά του πίλου υπάρχουν σωλήνες που καταλήγουν σε μικρούς λευκούς έως κιτρινωπούς πόρους.', 'Το χρώμα και η όψη των πόρων μεταβάλλονται κατά την ανάπτυξη.'],
    spores: [fungus, 'Λεία, σχεδόν ατρακτοειδή σπόρια. Το αποτύπωμα σπορίων είναι ελαιοκάστανο.', 'Η ταυτοποίηση απαιτεί συνεξέταση πολλών γνωρισμάτων.'],
    substrate: [fungus, 'Τα καρποσώματα αναπτύσσονται στο έδαφος κάτω από δέντρα.', 'Περιγραφή υποστρώματος από περιφερειακό οδηγό.'],
    nutrition: [fungus, 'Εκτομυκορριζικός τρόπος θρέψης μέσω συμβίωσης με ρίζες φυτών.', 'Η συσχέτιση δεν ταυτοποιεί τον ξενιστή ενός μεμονωμένου καρποσώματος.'],
    mycorrhiza: [fungus, 'Ο οδηγός το αναφέρει κάτω από οξιές και σημύδες, καθώς και κάτω από ορισμένα κωνοφόρα.', 'Ενδεικτικές συσχετίσεις του οδηγού, χωρίς αντιστοίχιση σε ελληνικούς πληθυσμούς.'],
    fruitingSeason: [fungus, 'Ιούνιος–Οκτώβριος στη Βρετανία και την Ιρλανδία, σύμφωνα με τον οδηγό.', 'Το διάστημα αφορά τη συγκεκριμένη περιοχή. Η περίοδος στην Ελλάδα δεν έχει επαληθευτεί.'],
  }]],
]);

// Undated web references carry the reviewed edition date separately from publication.
export function scientificReferences(subject, signal) {
  signal.throwIfAborted();
  const entry = catalog.get(String(subject.key));
  if (!entry || entry[0] !== subject.name || entry[1] !== subject.taxonomy.kingdom) return {};
  return Object.fromEntries(Object.entries(entry[2]).map(([field, [referenceData, value, limitations]]) => {
    const [name, author, url, scope] = referenceData;
    return [field, [{ value, source: { name, author, url },
      version: 'Αχρονολόγητη ιστοσελίδα · έκδοση ελέγχου ' + scientificContentVersion,
      scope, limitations, verified: 'verified' }]];
  }));
}
