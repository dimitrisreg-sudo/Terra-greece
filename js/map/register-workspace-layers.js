export function registerWorkspaceLayers(registry, { trails, routeEditor, routeLayer, gpsLayer, measurements, places }) {
  registry.register({
    id: 'manager-trails', group: 'routes', kind: 'toggle', label: 'Μονοπάτια OpenStreetMap',
    read: () => {
      const { enabled, status, limited, previousArea } = trails.state();
      const messages = { idle: 'Αναζήτηση από την ενότητα Μονοπάτια', loading: 'loading',
        ready: limited ? 'Μερικά αποτελέσματα' : previousArea ? 'Προβολή προηγούμενης περιοχής' : 'ready',
        limited: 'Προσωρινός περιορισμός του Overpass', error: 'Το Overpass δεν είναι διαθέσιμο' };
      return { checked: enabled, status: enabled ? messages[status] : '' };
    },
    set: visible => trails.setEnabled(visible),
  });
  registry.register({
    id: 'manager-route', group: 'routes', kind: 'toggle', label: 'Σχέδιο διαδρομής',
    read: () => ({ checked: routeLayer.visible, status: routeEditor.state().metrics.count
      ? 'Πρόχειρο διαδρομής' : 'Δεν υπάρχει γεωμετρία διαδρομής' }),
    set: visible => routeLayer.setVisible(visible),
  });
  registry.register({
    id: 'manager-places', group: 'personal', kind: 'toggle', label: 'Αγαπημένα',
    read: () => ({ checked: places.state().visible, status: places.state().places.length + ' τοπικά σημεία' }),
    set: visible => places.setVisible(visible),
  });
  registry.register({
    id: 'manager-gps', group: 'tools', label: 'Καθοδήγηση GPS',
    read: () => ({ status: { stopped: 'Ανενεργή', active: 'Ενεργή συνεδρία προσκηνίου',
      waiting: 'Αναμονή θέσης', hidden: 'Η συνεδρία τερματίστηκε στο παρασκήνιο',
      stale: 'Αναμονή νεότερης θέσης', timeout: 'Έληξε ο χρόνος λήψης θέσης',
    }[gpsLayer.status] ?? 'Η θέση δεν είναι διαθέσιμη' }),
  });
  registry.register({
    id: 'manager-measurements', group: 'tools', label: 'Μετρήσεις',
    read: () => ({ status: measurements.state().active ? 'Ενεργό εργαλείο' : measurements.hasDraft()
      ? 'Πρόχειρο διαθέσιμο στα Εργαλεία' : 'Ανενεργό εργαλείο' }),
  });
  for (const owner of [trails, routeEditor, places, measurements]) owner.subscribe(registry.refresh);
}
