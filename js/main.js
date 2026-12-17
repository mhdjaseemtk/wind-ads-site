/* =========================================================
   Wind Ads homepage: interactions (jQuery 3.7 + Bootstrap 5)
   ========================================================= */
$(function () {
  "use strict";

  var $win = $(window);
  var $header = $("#siteHeader");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header shadow, back-to-top button, active nav link ---------- */
  var $toTop = $("#toTop");
  var $navLinks = $("#mainNav .nav-link");
  var sections = $navLinks.map(function () { return $($(this).attr("href")); }).get();

  function onScroll() {
    var y = $win.scrollTop();
    $header.toggleClass("is-scrolled", y > 10);
    if (y > 700) { $toTop.fadeIn(200); } else { $toTop.fadeOut(200); }

    var current = null;
    $.each(sections, function (i, $s) {
      if ($s.length && $s.offset().top - 140 <= y) { current = $s.attr("id"); }
    });
    $navLinks.removeClass("active").filter('[href="#' + current + '"]').addClass("active");
  }
  $win.on("scroll", onScroll);
  onScroll();

  $toTop.on("click", function () {
    $("html, body").animate({ scrollTop: 0 }, reduceMotion ? 0 : 500);
  });

  /* ---------- Mobile menu: close the Bootstrap offcanvas after a link tap ---------- */
  var menuEl = document.getElementById("mobileMenu");
  $("#mobileMenu a").on("click", function () {
    var menu = bootstrap.Offcanvas.getInstance(menuEl);
    if (menu) { menu.hide(); }
  });

  /* ---------- Scroll reveal ---------- */
  var $reveal = $(".reveal, .reveal-x");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      $.each(entries, function (i, entry) {
        if (entry.isIntersecting) {
          var $el = $(entry.target);
          // small stagger for siblings that appear together
          $el.css("transition-delay", ($el.index() % 3) * 0.08 + "s").addClass("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    $reveal.each(function () { io.observe(this); });
  } else {
    $reveal.addClass("is-visible");
  }

  /* ---------- Client marquee: clone the names so the loop is seamless ---------- */
  var $marquee = $("#marquee");
  $marquee.children().clone().attr("aria-hidden", "true").appendTo($marquee);

  /* ---------- Industries slider ---------- */
  var $rail = $("#indRail");
  function cardStep() { return $rail.find(".ind-card").first().outerWidth(true) + 20; }
  function updateIndButtons() {
    var max = $rail[0].scrollWidth - $rail.innerWidth() - 2;
    $("#indPrev").prop("disabled", $rail.scrollLeft() <= 2).css("opacity", $rail.scrollLeft() <= 2 ? 0.4 : 1);
    $("#indNext").prop("disabled", $rail.scrollLeft() >= max).css("opacity", $rail.scrollLeft() >= max ? 0.4 : 1);
  }
  $("#indPrev").on("click", function () { $rail.animate({ scrollLeft: $rail.scrollLeft() - cardStep() }, 400); });
  $("#indNext").on("click", function () { $rail.animate({ scrollLeft: $rail.scrollLeft() + cardStep() }, 400); });
  $rail.on("scroll", updateIndButtons);
  $win.on("resize", updateIndButtons);
  updateIndButtons();

  /* ---------- Testimonials slider ---------- */
  var $slides = $("#testi .slide");
  var $dots = $("#testi .dots button");
  var tIndex = 0;
  function showTesti(i) {
    tIndex = (i + $slides.length) % $slides.length;
    $slides.removeClass("active").hide().eq(tIndex).addClass("active").fadeIn(reduceMotion ? 0 : 400);
    $dots.removeClass("on").eq(tIndex).addClass("on");
  }
  $dots.on("click", function () { showTesti($dots.index(this)); });
  var tTimer = setInterval(function () { showTesti(tIndex + 1); }, 6000);
  $("#testi").on("mouseenter", function () { clearInterval(tTimer); })
             .on("mouseleave", function () { tTimer = setInterval(function () { showTesti(tIndex + 1); }, 6000); });

  /* ---------- Contact form: validate, then open the visitor's email app ---------- */
  var EMAIL = "windadsdigital@gmail.com";
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  $("#contactForm").on("submit", function (e) {
    e.preventDefault();
    var $f = $(this);
    var $email = $f.find("[name=email]");
    var $msg = $f.find("[name=message]");
    var ok = true;

    $email.toggleClass("is-invalid", !isEmail($.trim($email.val())));
    $msg.toggleClass("is-invalid", $.trim($msg.val()).length < 3);
    ok = !$f.find(".is-invalid").length;
    if (!ok) { $f.find(".is-invalid").first().trigger("focus"); return; }

    var name = $.trim($f.find("[name=name]").val());
    var kind = $f.find("[name=kind]:checked").val();
    var subject = (kind === "quote" ? "Quote request" : "Hello") + " from " + (name || "website visitor");
    var body = $.trim($msg.val()) + "\n\n" + name + "\n" + $.trim($email.val());
    window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

    $("#formStatus").text("Thanks! Your email app should open with your message ready to send.").removeAttr("hidden");
  });
  $("#contactForm").on("input", ".is-invalid", function () { $(this).removeClass("is-invalid"); });

  /* ---------- Newsletter ---------- */
  $("#newsletter").on("submit", function (e) {
    e.preventDefault();
    var $in = $(this).find("input");
    if (!isEmail($.trim($in.val()))) { $in.trigger("focus").css("border-color", "#e32527"); return; }
    $in.css("border-color", "");
    window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Wind Ads updates") + "&body=" + encodeURIComponent("Please send Wind Ads updates to " + $.trim($in.val()) + ".");
  });

  /* ---------- Footer year ---------- */
  $("#year").text(new Date().getFullYear());
});
