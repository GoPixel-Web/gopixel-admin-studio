/**
 * GoPixel Admin Studio Client Scripts
 */
jQuery(document).ready(function($) {
  // Tag third-party widgets and plugin cards that render their own light surface
  // so dark-mode text colours do not wash out headings or descriptions.
  function mwpColorIsLight(bg) {
    if (!bg || bg.indexOf('rgb') !== 0) return false;
    var parts = bg.substring(bg.indexOf('(') + 1, bg.indexOf(')')).split(',');
    if (parts.length < 3) return false;
    var alpha = parts.length > 3 ? parseFloat(parts[3]) : 1;
    if (isNaN(alpha) || alpha < 0.45) return false;
    var lum = 0.299 * parseInt(parts[0], 10) + 0.587 * parseInt(parts[1], 10) + 0.114 * parseInt(parts[2], 10);
    return lum > 185;
  }

  function mwpElementIsLightSurface(el) {
    var cs = window.getComputedStyle(el);
    if (mwpColorIsLight(cs.backgroundColor)) return true;
    var bgImg = cs.backgroundImage || '';
    if (bgImg && bgImg.indexOf('gradient(') !== -1) {
      var matches = bgImg.match(/rgba?\([^)]+\)/g);
      if (matches && matches.length) {
        for (var i = 0; i < matches.length; i++) {
          if (mwpColorIsLight(matches[i])) return true;
        }
      }
    }
    return false;
  }

  function mwpTagLightIslands() {
    var body = document.body;
    if (!body || !body.classList.contains('mwp-theme-active') || body.classList.contains('mwp-theme-light')) return;
    var candidates = document.querySelectorAll(
      '#wpcontent div, #wpcontent section, #wpcontent article, #wpcontent aside, #wpcontent header, #wpcontent main, body > div:not(#wpwrap):not(#wpadminbar):not(.mwp-toast-alert) div, body > div:not(#wpwrap):not(#wpadminbar):not(.mwp-toast-alert)'
    );
    var tagged = document.querySelectorAll('[data-mwp-light-island]').length;
    for (var i = 0; i < candidates.length && tagged < 140; i++) {
      var el = candidates[i];
      if (el.id === 'wpbody' || el.id === 'wpbody-content') continue;
      if (el.hasAttribute('data-mwp-light-island')) continue;
      if (el.classList.contains('notice') || el.classList.contains('updated') || el.classList.contains('error') || el.classList.contains('postbox') || el.classList.contains('plugin-card')) continue;
      if (el.closest('.mwp-studio-page-wrap, #screen-meta, #screen-meta-links, .theme-overlay, #plugin-information, .media-modal, [data-mwp-light-island]')) continue;
      var rect = el.getBoundingClientRect();
      if (rect.width < 140 || rect.height < 40) continue;
      if (mwpElementIsLightSurface(el)) {
        el.setAttribute('data-mwp-light-island', '1');
        tagged++;
      }
    }
  }
  mwpTagLightIslands();
  setTimeout(mwpTagLightIslands, 400);
  setTimeout(mwpTagLightIslands, 1200);
  $(window).on('load', mwpTagLightIslands);
  if (typeof MutationObserver !== 'undefined') {
    var mwpIslandTimer = null;
    var mwpScheduleIslandScan = function() {
      if (mwpIslandTimer) clearTimeout(mwpIslandTimer);
      mwpIslandTimer = setTimeout(mwpTagLightIslands, 80);
    };
    var wpContentRoot = document.getElementById('wpcontent');
    if (wpContentRoot) {
      new MutationObserver(mwpScheduleIslandScan).observe(wpContentRoot, { childList: true, subtree: true });
    }
    if (document.body) {
      new MutationObserver(mwpScheduleIslandScan).observe(document.body, { childList: true, subtree: false });
    }
  }

  // Client-side safeguard for Howdy greeting removal
  var $myAccount = $('#wp-admin-bar-my-account > .ab-item, #wp-admin-bar-my-account a.ab-item');
  if ($myAccount.length) {
    $myAccount.contents().each(function() {
      if (this.nodeType === 3 && /howdy/i.test(this.nodeValue)) {
        this.nodeValue = this.nodeValue.replace(/Howdy,?\s*/gi, '');
      }
    });
  }

  // Ensure unwanted legacy items never leak into admin bar
  $('#wpadminbar').find('li, .ab-item').each(function() {
    var txt = $(this).text().toLowerCase();
    var id = ($(this).attr('id') || '').toLowerCase();
    if (txt.indexOf('purge fast cache') !== -1 || txt.indexOf('staging sync') !== -1 || txt.indexOf('live telemetry') !== -1 ||
        id.indexOf('staging-sync') !== -1 || id.indexOf('telemetry') !== -1) {
      $(this).remove();
    }
  });

  // Ensure maintenance alert badge is never duplicated and sits right before/above the site name link
  function positionMaintenanceAlertNode() {
    var $maintNodes = $('#wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert, #wpadminbar #wp-admin-bar-mwp-maintenance-warning');
    if ($maintNodes.length > 1) {
      $maintNodes.slice(1).remove();
      $maintNodes = $('#wpadminbar #wp-admin-bar-mwp-maintenance-mode-alert');
    }
    var $siteNameNode = $('#wpadminbar #wp-admin-bar-site-name');
    if ($maintNodes.length && $siteNameNode.length) {
      if (!$maintNodes.next().is($siteNameNode)) {
        $maintNodes.insertBefore($siteNameNode);
      }
    }
  }
  positionMaintenanceAlertNode();
  setTimeout(positionMaintenanceAlertNode, 100);
  setTimeout(positionMaintenanceAlertNode, 500);

  // Client-side toast helper
  function showMwpToast(message) {
    var $toast = $('<div class="mwp-toast-alert"><span class="dashicons dashicons-yes-alt"></span> ' + message + '</div>');
    $('body').append($toast);
    setTimeout(function() { $toast.addClass('is-visible'); }, 50);
    setTimeout(function() {
      $toast.removeClass('is-visible');
      setTimeout(function() { $toast.remove(); }, 300);
    }, 4000);
  }

  // Sub-tabs switching in Studio modules
  $(document).on('click', '.mwp-tab-btn', function(e) {
    e.preventDefault();
    var $btn = $(this);
    var target = $btn.data('target');
    if (!target) return;
    $btn.closest('div').find('.mwp-tab-btn').removeClass('is-active');
    $btn.addClass('is-active');
    $('.mwp-tab-content').hide();
    $('#' + target).fadeIn(150);
  });

  // Instant AJAX deactivation of Maintenance Mode
  $(document).on('click', '.mwp-deactivate-maint-btn', function(e) {
    e.preventDefault();
    var $btn = $(this);
    var nonce = $btn.data('nonce') || $('input[name="mwpas_studio_nonce"]').val();
    $btn.text('Deactivating...').css('opacity', '0.7').prop('disabled', true);

    $.post(ajaxurl, {
      action: 'mwpas_deactivate_maintenance',
      nonce: nonce
    }, function(res) {
      if (res && res.success) {
        $('#mwp-maintenance-alert-banner, #mwp-studio-maintenance-banner, #wp-admin-bar-mwp-maintenance-mode-alert, #wp-admin-bar-mwp-maintenance-warning').slideUp(250, function() {
          $(this).remove();
        });
        $('input[name="maint_enabled"]').prop('checked', false);
        $('.mwp-status-pill').removeClass('is-active').addClass('is-dormant').find('span:last-child').text('DISABLED (PUBLIC LIVE)');
        showMwpToast('Maintenance Mode Deactivated. Your website is live for all visitors!');
      } else {
        var $form = $btn.closest('div').find('.mwp-fallback-deactivate-form');
        if ($form.length) {
          $form.submit();
        } else {
          location.reload();
        }
      }
    }).fail(function() {
      var $form = $btn.closest('div').find('.mwp-fallback-deactivate-form');
      if ($form.length) {
        $form.submit();
      } else {
        location.reload();
      }
    });
  });

  // Live simulator preview updates
  $(document).on('input', 'input[name="maint_heading"]', function() {
    $('#mwp-sim-heading').text($(this).val() || 'Under Scheduled Maintenance');
  });
  $(document).on('input', 'textarea[name="maint_content"]', function() {
    $('#mwp-sim-content').text($(this).val() || 'We are performing scheduled upgrades. We will be back online shortly!');
  });
  $(document).on('input change', 'input[name="maint_bg_color"]', function() {
    var val = $(this).val();
    $('#mwp-sim-canvas').css('background-color', val);
    $('#mwp-sim-color-code').text(val);
  });

  // Only execute theme-specific drawer when user has explicitly enabled the theme
  if (!$('body').hasClass('mwp-theme-active')) {
    return;
  }

  // Setup notices drawer (respects theme.hideAdminNoticesInDrawer via body class)
  if ($('body').hasClass('mwp-notices-drawer-on')) {
  $('body').append('<div id="mwp-notices-drawer" class="mwp-notices-drawer"><h3>' + 
    'Notifications & Notices' + '</h3><div class="mwp-drawer-content"></div></div>');
  
  // Collect all standard admin notices into the drawer (excluding critical maintenance notice)
  var noticesCount = 0;
  $('.notice, .updated, .error, .update-nag').not('.mwp-maintenance-notice').each(function() {
    $(this).appendTo('#mwp-notices-drawer .mwp-drawer-content');
    noticesCount++;
  });
  if (noticesCount > 0) {
    $('#wp-admin-bar-mwp-notices-drawer-toggle').show();
    $('#wp-admin-bar-mwp-notices-drawer-toggle .mwp-badge-count').text(noticesCount).show();
  } else {
    $('#wp-admin-bar-mwp-notices-drawer-toggle').hide();
  }

  // Toggle drawer
  $(document).on('click', '.mwp-notices-trigger, #wp-admin-bar-mwp-notices-drawer-toggle a', function(e) {
    e.preventDefault();
    $('#mwp-notices-drawer').toggleClass('is-open');
  });

  $(document).on('click', function(e) {
    if (!$(e.target).closest('#mwp-notices-drawer, #wp-admin-bar-mwp-notices-drawer-toggle').length) {
      $('#mwp-notices-drawer').removeClass('is-open');
    }
  });
  }

  // Viewport-aware submenu collision detector and vertical auto-positioner
  function adjustSubmenuPosition($li) {
    if (!$li || !$li.length) return;
    
    // Skip if active in-line submenu in expanded (non-folded) sidebar
    var isFolded = $('body').hasClass('folded');
    if ($li.hasClass('wp-has-current-submenu') && !isFolded) {
      var $inlineSub = $li.children('.wp-submenu');
      if ($inlineSub.length && $inlineSub[0]) {
        $inlineSub[0].style.removeProperty('margin-top');
        $inlineSub[0].style.removeProperty('top');
        $inlineSub[0].style.removeProperty('bottom');
        $inlineSub[0].style.removeProperty('max-height');
        $inlineSub[0].style.removeProperty('overflow-y');
      }
      return;
    }

    var $sub = $li.children('.wp-submenu');
    if (!$sub.length || !$sub[0]) return;
    var subEl = $sub[0];

    // Clear any previous clamp and WordPress core's hover adjustment before measuring
    subEl.style.removeProperty('margin-top');
    subEl.style.removeProperty('max-height');
    subEl.style.removeProperty('overflow-y');

    // In case the submenu was hidden, temporarily ensure it can be measured accurately
    var prevDisplay = subEl.style.display;
    var prevVisibility = subEl.style.visibility;
    if (window.getComputedStyle(subEl).display === 'none') {
      subEl.style.visibility = 'hidden';
      subEl.style.display = 'block';
    }

    var subHeight = Math.max(subEl.scrollHeight || 0, subEl.offsetHeight || 0) || 260;

    if (prevDisplay !== undefined && prevDisplay !== '') {
      subEl.style.display = prevDisplay;
    } else {
      subEl.style.removeProperty('display');
    }
    if (prevVisibility !== undefined && prevVisibility !== '') {
      subEl.style.visibility = prevVisibility;
    } else {
      subEl.style.removeProperty('visibility');
    }

    var liRect = $li[0].getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var adminBarHeight = 32;
    var wpAdminBar = document.getElementById('wpadminbar');
    if (wpAdminBar) {
      adminBarHeight = wpAdminBar.offsetHeight || 32;
    }
    var bottomPadding = 12;
    var minTop = adminBarHeight + 8;

    // Stable rule: anchor to the item top when it fits; otherwise align the bottom to the viewport
    if ((liRect.top + subHeight) <= (vh - bottomPadding)) {
      subEl.style.setProperty('top', '0px', 'important');
      subEl.style.setProperty('bottom', 'auto', 'important');
    } else {
      var targetViewportTop = (vh - bottomPadding) - subHeight;

      if (targetViewportTop < minTop) {
        targetViewportTop = minTop;
        subEl.style.setProperty('max-height', ((vh - bottomPadding) - minTop) + 'px', 'important');
        subEl.style.setProperty('overflow-y', 'auto', 'important');
      }

      subEl.style.setProperty('top', Math.round(targetViewportTop - liRect.top) + 'px', 'important');
      subEl.style.setProperty('bottom', 'auto', 'important');
    }
  }

  // Rock-solid Submenu Hover Transit & Intent Manager (Grace delay + bidirectional hover detection)
  var activeHoverLi = null;
  var hoverCloseTimer = null;

  function openSubmenu($li) {
    if (!$li || !$li.length) return;
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
      hoverCloseTimer = null;
    }
    // Immediately deactivate and clean up ALL OTHER top-level menu items
    $('#adminmenu li.menu-top').not($li).each(function() {
      var $other = $(this);
      $other.removeClass('mwp-hover-active opensub');
      $other.removeData('mwp-submenu-pos');
      var $otherSub = $other.children('.wp-submenu');
      if ($otherSub.length && (!$other.hasClass('wp-has-current-submenu') || $('body').hasClass('folded'))) {
        $otherSub[0].style.removeProperty('margin-top');
        $otherSub[0].style.removeProperty('top');
        $otherSub[0].style.removeProperty('bottom');
        $otherSub[0].style.removeProperty('max-height');
        $otherSub[0].style.removeProperty('overflow-y');
      }
    });

    // Position once per opening. Re-running on submenu mouseenter/focusin caused hover jitter.
    var alreadyPositioned = $li.data('mwp-submenu-pos') === true;
    activeHoverLi = $li;
    $li.addClass('mwp-hover-active opensub');
    if (!alreadyPositioned) {
      adjustSubmenuPosition($li);
      $li.data('mwp-submenu-pos', true);
    }
  }

  function scheduleCloseSubmenu($li, delay) {
    if (!$li || !$li.length) return;
    if (hoverCloseTimer) {
      clearTimeout(hoverCloseTimer);
    }
    hoverCloseTimer = setTimeout(function() {
      closeSubmenu($li, false);
      hoverCloseTimer = null;
    }, delay || 220);
  }

  function closeSubmenu($li, immediate) {
    if (!$li || !$li.length) return;
    $li.removeClass('mwp-hover-active opensub');
    $li.removeData('mwp-submenu-pos');
    if (activeHoverLi && activeHoverLi[0] === $li[0]) {
      activeHoverLi = null;
    }
    var $sub = $li.children('.wp-submenu');
    if ($sub.length && $sub[0] && (!$li.hasClass('wp-has-current-submenu') || $('body').hasClass('folded'))) {
      $sub[0].style.removeProperty('margin-top');
      $sub[0].style.removeProperty('top');
      $sub[0].style.removeProperty('bottom');
      $sub[0].style.removeProperty('max-height');
      $sub[0].style.removeProperty('overflow-y');
    }
  }

  // Bind hover and keyboard focus events on all top-level admin menu items
  $(document).on('mouseenter focusin', '#adminmenu li.menu-top', function() {
    var $li = $(this);
    // Blur any previously focused element in adminmenu if moving to a different item
    if (document.activeElement && document.activeElement !== this && !$.contains(this, document.activeElement) && $(document.activeElement).closest('#adminmenu').length) {
      try { document.activeElement.blur(); } catch(err) {}
    }
    openSubmenu($li);
  });

  $(document).on('mouseleave focusout', '#adminmenu li.menu-top', function(e) {
    var $li = $(this);
    var related = e.relatedTarget || e.toElement;
    if (related && ($li[0] === related || (typeof $li[0].contains === 'function' && $li[0].contains(related)))) {
      return;
    }
    scheduleCloseSubmenu($li, 240);
  });

  // Keep submenu active when mouse enters or hovers anywhere on the flyout submenu
  $(document).on('mouseenter focusin', '#adminmenu .wp-submenu', function() {
    var $li = $(this).closest('li.menu-top');
    if ($li.length) {
      openSubmenu($li);
    }
  });

  $(document).on('mouseleave focusout', '#adminmenu .wp-submenu', function(e) {
    var $li = $(this).closest('li.menu-top');
    if ($li.length) {
      var related = e.relatedTarget || e.toElement;
      if (related && ($li[0] === related || (typeof $li[0].contains === 'function' && $li[0].contains(related)))) {
        return;
      }
      scheduleCloseSubmenu($li, 240);
    }
  });

  // Watch for WordPress core toggling .opensub dynamically (e.g. keyboard navigation or touch)
  if (window.MutationObserver) {
    var menuObserver = new MutationObserver(function(mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var mutation = mutations[i];
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          var target = mutation.target;
          if (target && target.classList && target.classList.contains('opensub')) {
            var $target = $(target);
            if ($target.hasClass('mwp-hover-active') || $target.is(':hover') || $target.is(':focus-within')) {
              if ($target.data('mwp-submenu-pos') !== true) {
                adjustSubmenuPosition($target);
                $target.data('mwp-submenu-pos', true);
              }
            } else if (activeHoverLi && activeHoverLi[0] !== target) {
              $target.removeClass('opensub');
            }
          }
        }
      }
    });
    var adminMenuNode = document.getElementById('adminmenu');
    if (adminMenuNode) {
      menuObserver.observe(adminMenuNode, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }
  }

  // Window resize handler
  $(window).on('resize orientationchange', function() {
    var $activeItem = $('#adminmenu li.menu-top.opensub, #adminmenu li.menu-top:hover');
    if ($activeItem.length) {
      adjustSubmenuPosition($activeItem.first());
    }
  });
});
