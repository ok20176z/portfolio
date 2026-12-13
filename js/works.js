/* Works data. To add a project: add one object to WORKS and create works/<slug>.html.
   Each project can have several "chapters" shown as cards on the home page. */
window.WORKS = [
  {
    slug: "movi",
    title: "MOVI",
    type: "Companion robot",
    year: "2026",
    team: "Team of 2",
    cover: "assets/img/s_hero.jpg",
    href: "works/movi.html",
    chapters: [
      { title: "MOVI", type: "Companion robot", role: "Product design", anchor: "#product",
        media: ["assets/img/cu_visor.jpg", "vid:assets/vid/treat_2.mp4|assets/img/s_hero.jpg", "assets/img/movi_side.jpg"] },
      { title: "MOVI Charging Dock", type: "Product", role: "Product design", anchor: "#dock",
        media: ["assets/img/dock_34.jpg", "vid:assets/vid/charge_4.mp4|assets/img/dock_movi_lying.jpg", "assets/img/dock_cable.jpg"] },
      { title: "MOVI Brand", type: "Naming · Logo · Package", role: "Brand design", anchor: "#brand",
        media: ["assets/img/pkg_closed.jpg", "vid:assets/vid/logo_overview.mp4|assets/img/logo_still.jpg", "assets/img/pkg_unbox.jpg"] },
      { title: "MOVI App", type: "Mobile app", role: "UI design", anchor: "#app",
        media: ["assets/img/app_icon.jpg", "assets/img/app_scene.jpg", "assets/img/s_smart.jpg"] }
    ]
  }
];
