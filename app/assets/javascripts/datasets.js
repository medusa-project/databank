// work-around turbo links to trigger ready function stuff on every page.

var ready;
ready = function () {
  jQuery(".bytestream_name").css("visibility", "hidden");

  jQuery("#agree-button").prop("disabled", true);

  // add aria-label "previous page" to the previous page link and "next page" to the next page link for accessibility
  // previous link is within ul.pagination li.prev and next link is within ul.pagination li.next
  jQuery("ul.pagination li.prev a").attr("aria-label", "Previous page");
  jQuery("ul.pagination li.next a").attr("aria-label", "Next page");

  jQuery("#review-then-publish-btn").click(function () {
    jQuery("#offer_review_h").modal("hide");
    window.location.href = "/datasets/" + dataset_key + "/request_review";
  });
  jQuery("#review-btn").click(function () {
    window.location.href = "/datasets/" + dataset_key + "/request_review";
  });

  jQuery("#addReviewerBtn")
    .off("click")
    .on("click", function () {
      addReviewerRow();
    });
  jQuery("#addEditorBtn")
    .off("click")
    .on("click", function () {
      addEditorRow();
    });

  jQuery(document)
    .off("click.datasetActions", "[data-dataset-action]")
    .on("click.datasetActions", "[data-dataset-action]", function (event) {
      var action = jQuery(this).data("dataset-action");

      switch (action) {
        case "suppress-changelog":
          event.preventDefault();
          suppressChangelog();
          break;
        case "unsuppress-changelog":
          event.preventDefault();
          unsuppressChangelog();
          break;
        case "tmp-suppress-files":
          event.preventDefault();
          tmpSuppressFiles();
          break;
        case "tmp-suppress-metadata":
          event.preventDefault();
          tmpSuppressMetadata();
          break;
        case "unsuppress":
          event.preventDefault();
          unsuppress();
          break;
        case "perm-suppress-files":
          event.preventDefault();
          permSuppressFiles();
          break;
        case "perm-suppress-metadata":
          event.preventDefault();
          permSuppressMetadata();
          break;
        case "unsuppress-review":
          event.preventDefault();
          unsuppressReview();
          break;
        case "suppress-review":
          event.preventDefault();
          suppressReview();
          break;
        case "version-to-draft":
          event.preventDefault();
          version2draft();
          break;
        case "draft-to-version":
          event.preventDefault();
          draft2version();
          break;
        case "set-org-creators":
          event.preventDefault();
          setOrgCreators(
            jQuery(this).data("dataset-id"),
            jQuery(this).data("org-creators-value"),
          );
          break;
        case "import-globus":
          event.preventDefault();
          importFromGlobus();
          break;
        default:
          break;
      }
    });

  jQuery(document)
    .off("click.windowOpen", "[data-window-open-url]")
    .on("click.windowOpen", "[data-window-open-url]", function (event) {
      event.preventDefault();
      var url = jQuery(this).data("window-open-url");
      if (url) {
        window.open(url);
      }
    })
    .off("click.clearMsgMiddle", "[data-clear-msg-middle]")
    .on("click.clearMsgMiddle", "[data-clear-msg-middle]", function () {
      clear_msg_middle();
    });

  jQuery("#confirmPublishBtn")
    .off("click")
    .on("click", function () {
      update_and_publish();
    });

  jQuery("#confirmHelpBtn")
    .off("click")
    .on("click", function () {
      window.open("/help");
    });

  jQuery("#confirmCancelBtn")
    .off("click")
    .on("click", function () {
      var cancelUrl = jQuery(this).data("cancel-url");
      if (cancelUrl) {
        window.location.assign(cancelUrl);
      }
    });

  jQuery(".choose_review_block_v").click(function () {
    jQuery("#choose_review_v").trigger("click");
  });

  jQuery(".choose_continue_block_v").click(function () {
    jQuery("#choose_continue_v").trigger("click");
  });

  jQuery(".choose_review_block_h").click(function () {
    jQuery("#choose_review_h").trigger("click");
  });

  jQuery(".choose_continue_block_h").click(function () {
    jQuery("#choose_continue_h").trigger("click");
  });

  jQuery("#keyword-text").keyup(handleKeywordKeyup);
  jQuery("#keyword-text").blur(handleKeywordKeyup);

  // handle non-chrome datepicker:
  if (!Modernizr.inputtypes.date) {
    jQuery("#dataset_release_date").prop({ type: "text" });
    jQuery("#dataset_release_date").prop({ placeholder: "YYYY-MM-DD" });
    jQuery("#dataset_release_date").prop({ "data-mask": "9999-99-99" });

    jQuery("#dataset_release_date").datepicker({
      inline: true,
      showOtherMonths: true,
      minDate: 0,
      maxDate: "+1Y",
      dateFormat: "yy-mm-dd",
      defaultDate: new Date(),
    });
  }

  // dynamically hide/show long description text
  var showChar = 140;
  var ellipsesText = "...";
  var moreText = "more description";
  var lessText = "less description";
  jQuery(".more").each(function () {
    var content = jQuery(this).html();

    if (content.length > showChar) {
      var visibleContent = content.slice(0, showChar);
      var hiddenContent = content.slice(showChar);

      var html =
        `${visibleContent}<span class="moreellipses">${ellipsesText}&nbsp;</span>` +
        `<span class="morecontent"><span>${hiddenContent}</span>&nbsp;&nbsp;` +
        `<button type="button" class="moreButton">${moreText}</button></span>`;

      jQuery(this).html(html);
    }
  });

  jQuery(".moreButton").click(function () {
    if (jQuery(this).hasClass("less")) {
      jQuery(this).removeClass("less");
      jQuery(this).html(moreText);
    } else {
      jQuery(this).addClass("less");
      jQuery(this).html(lessText);

      // move focus to the anchor with the dataset-link class that comes before this element
      var $moreClasses = jQuery(this).parent().parent().attr("class");
      var moreKey = $moreClasses.replace("more", "").trim();
      var $focusElement = jQuery("#link" + moreKey);
      if ($focusElement.length) {
        $focusElement.focus();
      } else {
        // Element not found, fail silently
      }
    }
    jQuery(this).parent().prev().toggle();
    jQuery(this).prev().toggle();
    return false;
  });

  // support for DataCite status and metadata fetching
  function checkDataciteStatus() {
    jQuery.ajax({
      url: "/datasets/" + dataset_key + "/datacite_status.json",
      type: "GET",
      dataType: "json",
      success: function (data) {
        if (data.status) {
          jQuery("#status-message").html(
            "<strong>Status:</strong> " + data.status,
          );
        } else {
          jQuery("#status-message").html(
            "<strong>Error:</strong> No status returned. Details have been logged.",
          );
        }
      },
      error: function (xhr, textStatus, errorThrown) {
        console.log("datacite_status error:", xhr, textStatus, errorThrown);
        jQuery("#status-message").html(
          "<strong>Error:</strong> Could not retrieve status. " +
            (xhr.responseJSON && xhr.responseJSON.error
              ? "Details: " + xhr.responseJSON.error
              : "Please try again or contact support."),
        );
      },
    });
  }

  // Add click handler for the Check Status button
  jQuery("[data-action='check-datacite-status']").on("click", function (event) {
    event.preventDefault();
    checkDataciteStatus();
  });

  function fetchDataciteMetadata() {
    jQuery.ajax({
      url: "/datasets/" + dataset_key + "/datacite_metadata.json",
      type: "GET",
      dataType: "json",
      success: function (data) {
        if (data) {
          jQuery("#metadata-message").html(
            "<strong>Current Metadata:</strong> " +
              JSON.stringify(data, null, 2),
          );
        } else {
          jQuery("#metadata-message").html(
            "<strong>Error:</strong> No metadata returned. Details have been logged.",
          );
        }
      },
      error: function (xhr, textStatus, errorThrown) {
        console.log("datacite_metadata error:", xhr, textStatus, errorThrown);
        jQuery("#metadata-message").html(
          "<strong>Error:</strong> Could not retrieve metadata. " +
            (xhr.responseJSON && xhr.responseJSON.error
              ? "Details: " + xhr.responseJSON.error
              : "Please try again or contact support."),
        );
      },
    });
  }

  // Add click handler for the Fetch Metadata button
  jQuery("[data-action='fetch-datacite-metadata']").on(
    "click",
    function (event) {
      event.preventDefault();
      fetchDataciteMetadata();
    },
  );

  var numChecked = jQuery("input.checkFile:checked").length;

  jQuery(".checkFileSelectedCount").html("(" + numChecked + ")");

  jQuery("#checkAllFiles").click(function () {
    jQuery(".checkFileGroup").prop("checked", jQuery(this).prop("checked"));

    var numChecked = jQuery("input.checkFile:checked").length;

    jQuery(".checkFileSelectedCount").html("(" + numChecked + ")");
  });

  jQuery("#checkAllVFiles").click(function () {
    jQuery(".checkVFileGroup").prop("checked", jQuery(this).prop("checked"));
  });

  jQuery("#cancel-button").click(function () {
    handleNotAgreed();
  });

  jQuery("#new-exit-button").click(function () {
    var $form = jQuery("#new_dataset");
    if (
      $form.find("input[type='hidden'][name='context'][value='exit']")
        .length === 0
    ) {
      $form.append("<input type='hidden' name='context' value='exit' />");
    }
    window.onbeforeunload = null;
    jQuery(this).prop("disabled", true);
    $form.submit();
  });

  // the edit_datafile class is automatically generated by the form builder for each datafile edit form.
  // In this application, there is only one editable datafile on the page at a time,
  // so this is not a problem, but if that ever changes, this code will need to be updated.
  jQuery("#update_datafile").click(function () {
    window.onbeforeunload = null;
    jQuery(".edit_datafile").submit();
  });

  jQuery(".new-save").hide();

  jQuery(".preview").hide();
  jQuery(".markdown_preview").hide();

  var $navItems = jQuery(".nav-item");
  $navItems.click(function () {
    $navItems.removeClass("current");
    jQuery(this).addClass("current");
  });

  jQuery("#update-save-button").click(function () {
    if (jQuery(".invalid-name").length > 0) {
      alert("All names must be complete.");
      jQuery(".invalid-name > input").first().focus();
      return;
    }
    if (jQuery(".progress-bar").length === 0) {
      window.onbeforeunload = null;
      jQuery("[id^=edit_dataset]").submit();
    } else {
      alert("UPLOADS IN PROGRESS. Try again once uploads are complete.");
    }
  });

  jQuery("#update-confirm").prop("disabled", true);
  jQuery("#update-confirm")
    .off("click")
    .on("click", function () {
      confirm_update();
    });

  jQuery("[id^=edit_dataset] :input").on("keyup change", function () {
    jQuery("#update-confirm").prop("disabled", false);
  });

  jQuery("#save-exit-button").click(function () {
    if (jQuery(".invalid-email").length === 0) {
      if (jQuery(".progress-bar").length === 0) {
        var $form = jQuery("[id^=edit_dataset]");
        if ($form.find("input[name='context']").length === 0) {
          $form.append("<input type='hidden' name='context' value='exit' />");
        }
        window.onbeforeunload = null;
        $form.submit();
      } else {
        alert("UPLOADS IN PROGRESS. Try again once uploads are complete.");
      }
    } else {
      alert("Email address must be in a valid format.");
      jQuery(".invalid-email").first().focus();
    }
  });

  jQuery("input.dataset").change(function () {
    if (jQuery(this).val() !== "") {
      window.onbeforeunload = confirmOnPageExit;
    }
  });

  jQuery("#dataset_title").change(function () {
    if (
      jQuery("input[name='dataset[publication_state]']").val() === "draft" ||
      jQuery(this).val() !== ""
    ) {
      var titleValue = jQuery(this).val();
      var cleanTitle = DOMPurify.sanitize(titleValue);
      jQuery("#title-preview").html(cleanTitle + ".");
      jQuery("#update-save-button").prop("disabled", false);
    } else {
      alert("Published Dataset must have a title.");
      jQuery("#update-save-button").prop("disabled", true);
    }
  });

  jQuery("#dataset_publication_year").change(function () {
    var yearValue = jQuery(this).val();
    var cleanYear = DOMPurify.sanitize(yearValue);
    jQuery("#year-preview").html("(" + cleanYear + "):");
  });

  jQuery("#dataset_identifier").change(function () {
    var identifierValue = jQuery(this).val();
    var cleanIdentifier = DOMPurify.sanitize(identifierValue);
    jQuery("#doi-preview").html("https://doi.org/" + cleanIdentifier);
  });

  jQuery("#show-all-button").click(function () {
    window.location.assign("/datasets");
  });

  if (!jQuery("#dataset_embargo").val()) {
    jQuery("#release-date-picker").hide();
  }

  jQuery("#dataset_embargo").change(function () {
    jQuery("#update-confirm").prop("disabled", false);
    switch (jQuery(this).val()) {
      case "file embargo":

      case "metadata embargo":
        jQuery("#release-date-picker").show();
        break;
      default:
        jQuery("#dataset_release_date").val("");
        jQuery("#release-date-picker").hide();
    }
  });

  jQuery('[data-toggle="tooltip"]').tooltip();

  jQuery("#api-modal-btn").click(function () {
    jQuery.ajax({
      url: "/datasets/" + dataset_key + "/get_current_token",
      type: "GET",
      dataType: "json",
      success: function (data) {
        if (data.token && data.token !== "none") {
          jQuery("#token-header").text("Here is your token:");
          setTokenExamples(data.token);
        } else {
          getNewToken();
        }
      },
      error: function () {
        alert(
          "We're sorry, something went wrong when retrieving your token. Please try again or contact support.",
        );
      },
    });

    jQuery("#api-modal").modal("show");
  });

  jQuery("#reserve-doi-btn").click(function () {
    jQuery.getJSON(
      "/datasets/" + dataset_key + "/reserve_doi",
      function (data) {
        if (data.status && data.status == "ok") {
          jQuery("#deposit").modal("show");

          jQuery("#your-doi-here").html(
            "We've reserved a DOI for you: " +
              data.doi +
              ", but your dataset is not yet published.",
          );
        } else {
          alert(
            "We're sorry, something went wrong during an attempt to reserve a DOI for this dataset.",
          );
        }
      },
    );
  });
};

var Reflector = function (obj) {
  this.getProperties = function () {
    var properties = [];
    for (var prop in obj) {
      if (typeof obj[prop] != "function") {
        properties.push(prop);
      }
    }
    return properties;
  };
};

function pad(n) {
  return n < 10 ? "0" + n : n;
}

// Delegates to Databank.agreement (dataset_agreement.js).
function setDepositor(email, name) {
  Databank.agreement.setDepositor(email, name);
}

function handleAgreeModal(email, name) {
  Databank.agreement.handleModal(email, name);
}

function handlePrivateYes() {
  Databank.agreement.handlePrivateYes();
}

function handlePrivateNA() {
  Databank.agreement.handlePrivateNA();
}

function handlePrivateNo() {
  Databank.agreement.handlePrivateNo();
}

function showDepositAgreementSelectionWarning() {
  Databank.agreement.showSelectionWarning();
}
function clearDepositAgreementSelectionWarning() {
  Databank.agreement.clearSelectionWarning();
}

function handleOwnerYes() {
  Databank.agreement.handleOwnerYes();
}

function handleOwnerNo() {
  Databank.agreement.handleOwnerNo();
}

function handleAgreeYes() {
  Databank.agreement.handleAgreeYes();
}

function handleAgreeNo() {
  Databank.agreement.handleAgreeNo();
}

function agree_answers_all_yes() {
  return Databank.agreement.allAnswersYes();
}

function agree_answers_none_no() {
  return Databank.agreement.noneAnswersNo();
}

function allow_agree_submit() {
  Databank.agreement.allowSubmit();
}

// Previously undefined — now delegates to Databank.agreement.handleNotAgreed.
function handleNotAgreed() {
  Databank.agreement.handleNotAgreed();
}

function clear_help_form() {
  jQuery("input .help").val("");
}

function validateReleaseDate() {
  var yearFromNow = new Date(
    new Date().setFullYear(new Date().getFullYear() + 1),
  );
  var releaseDate = new Date(jQuery("#dataset_release_date").val());

  if (releaseDate > yearFromNow) {
    alert(
      "The maximum amount of time that data can be delayed for publication is is 1 year.",
    );
    jQuery("#dataset_release_date").val(
      yearFromNow.getFullYear() +
        "-" +
        pad(yearFromNow.getMonth() + 1) +
        "-" +
        pad(yearFromNow.getDate()),
    );
  }
}

function filename_isdup(proposed_name) {
  var returnVal = false;

  jQuery.each(jQuery(".bytestream_name"), function (_index, value) {
    if (proposed_name === jQuery(value).val()) {
      returnVal = true;
    }
    if (jQuery(value).text() === proposed_name) {
      returnVal = true;
    }
  });

  return returnVal;
}

function offerDownloadLink() {
  var selected_files = jQuery('input[name="selected_files[]"]:checked');
  var web_id_string = "";
  var zip64_threshold = 4000000000;

  jQuery.each(selected_files, function (_index, value) {
    if (web_id_string !== "") {
      web_id_string = web_id_string + "~";
    }
    web_id_string = web_id_string + jQuery(value).val();
  });
  if (web_id_string !== "") {
    jQuery
      .ajax({
        url: "/datasets/" + dataset_key + "/download_link?",
        data: { web_ids: web_id_string },
        dataType: "json",
        success: function (result) {
          if (result.status === "ok") {
            jQuery(".download-link").html(
              "<h2><a href='" +
                result.url +
                "' target='_blank'>Download</a></h2>",
            );
            if (Number(result.total_size) > zip64_threshold) {
              jQuery(".download-help").html(
                "<p>For selections of files larger than 4GB, the zip file will be in zip64 format. To open a zip64 formatted file on OS X (Mac) requires additional software not built into the operating system since version 10.11. Options include 7zX and The Unarchiver. If a Windows system has trouble opening the zip file, 7-Zip can be used.</p>",
              );
            }
            jQuery("#downloadLinkModal")
              .off("shown.bs.modal.downloadLinkFocus")
              .on("shown.bs.modal.downloadLinkFocus", function () {
                var anchor = jQuery(this).find(".download-link a").get(0);
                if (anchor) {
                  anchor.focus();
                }
              });
            jQuery("#downloadLinkModal").modal("show");
          } else {
            console.log(result);
            jQuery(".download-link").html(
              "An unexpected error occurred.<br/>Details have been logged for review.<br/><a href='/help' target='_blank'>Contact the Research Data Service Team</a> with any questions.",
            );
            jQuery("#downloadLinkModal").modal("show");
          }
        },
        error: function (xhr, _ajaxOptions, thrownError) {
          console.log("error in offering download link");
          console.log(xhr.status);
          console.log(thrownError);
          jQuery(".download-link").html(
            "An unexpected error occurred.<br/>Details have been logged for review.<br/><a href='/help' target='_blank'>Contact the Research Data Service Team</a> with any questions.",
          );
          jQuery("#downloadLinkModal").modal("show");
        },
        //context: document.body
      })
      .done(function () {
        console.log("done");
      });
  }
}

function openRemoteFileModal() {
  jQuery("#remote-file-modal").modal();
}

function license_change_warning() {
  jQuery("#licenseChangeModal").modal();
}

function suppressChangelog() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("suppress_changelog");
    jQuery("#suppression_form").submit();
  }
}

function unsuppressChangelog() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("unsuppress_changelog");
    jQuery("#suppression_form").submit();
  }
}

function tmpSuppressFiles() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("temporarily_suppress_files");
    jQuery("#suppression_form").submit();
  }
}

function tmpSuppressMetadata() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("temporarily_suppress_metadata");
    jQuery("#suppression_form").submit();
  }
}

function unsuppressReview() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("unsuppress_review");
    jQuery("#suppression_form").submit();
  }
}
function suppressReview() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("suppress_review");
    jQuery("#suppression_form").submit();
  }
}

function version2draft() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("version_to_draft");
    jQuery("#suppression_form").submit();
  }
}

function draft2version() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("draft_to_version");
    jQuery("#suppression_form").submit();
  }
}

function unsuppress() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("unsuppress");
    jQuery("#suppression_form").submit();
  }
}

function permSuppressFiles() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("permanently_suppress_files");
    jQuery("#suppression_form").submit();
  }
}

function permSuppressMetadata() {
  if (window.confirm("Are you sure?")) {
    jQuery("#suppression_action").val("permanently_suppress_metadata");
    jQuery("#suppression_form").submit();
  }
}

function update_and_publish() {
  jQuery("[id^=edit_dataset]").append(
    "<input type='hidden' name='context' value='publish' />",
  );
  window.onbeforeunload = null;
  jQuery("[id^=edit_dataset]").submit();
}

function confirm_update() {
  // using patch because that method designation is in the form already
  if (jQuery(".invalid-email").length > 0) {
    alert("Email address must be in a valid format.");
    jQuery(".invalid-email").first().focus();
    return;
  }
  if (jQuery(".invalid-name").length > 0) {
    alert("All names must be complete.");
    jQuery(".invalid-name > input").first().focus();
    return;
  }

  jQuery("#validation-warning").empty();
  jQuery.ajax({
    url: "/datasets/" + dataset_key + "/validate_change2published",
    type: "patch",
    data: jQuery("[id^=edit_dataset]").serialize(),
    datatype: "json",
    success: function (data) {
      if (data.message === "ok") {
        reset_confirm_msg();
        jQuery("#deposit").modal("show");
      } else {
        jQuery("#validation-warning").html(
          '<div class="alert alert-alert">' + data.message + "</div>",
        );
        jQuery("#update-confirm").prop("disabled", true);
      }
    },
  });
}

/*function confirm_update(){
 if (jQuery(".invalid-input").length == 0) {
 reset_confirm_msg();
 jQuery('#deposit').modal('show');
 } else {
 alert("Email address must be in a valid format.");
 jQuery(".invalid-input").first().focus();
 }
 }*/

function show_release_date() {
  jQuery("#release-date-picker").show();
}

function reset_confirm_msg() {
  if (
    jQuery(".publish-msg").html() != undefined &&
    jQuery(".publish-msg").html().length > 0
  ) {
    var new_embargo = jQuery("#dataset_embargo").val();
    var release_date = jQuery("#dataset_release_date").val();

    jQuery
      .getJSON(
        "/datasets/" +
          dataset_key +
          "/confirmation_message?new_embargo_state=" +
          new_embargo +
          "&release_date=" +
          release_date,
        function (data) {
          jQuery(".publish-msg").html(data.message);
        },
      )
      .fail(function (xhr, textStatus, _errorThrown) {
        console.log("error" + textStatus);
        console.log(xhr.responseText);
      });
  } else {
    console.log("publish-msg element not found");
  }
}

function clear_msg_middle() {
  jQuery("#msg_middle").val("");
  //jQuery('.edit_admin').submit();
}

function getNewToken() {
  jQuery.getJSON(
    "/datasets/" + dataset_key + "/get_new_token",
    function (data) {
      window.has_current_token = true;
      jQuery("#token-header").text("Here is your new token:");
      setTokenExamples(data.token);
    },
  );
}

function setTokenExamples(upload_token) {
  jQuery(".current-token").html(
    "<p><strong>Current HTTP Authentication Token: </strong>" + upload_token,
  );
  jQuery("#token-button-text").text("View token for command line tools");
  jQuery(".command-to-copy").html(
    "<pre><code>python databank_api_client_v2.py " +
      dataset_key +
      " " +
      upload_token +
      " myfile.csv</code></pre>",
  );
  jQuery(".curl-to-copy").html(
    "<pre><code>curl -F &quot;binary=@my_datafile.csv&quot; -H &quot;Authorization: Token token=" +
      upload_token +
      "&quot; -H &quot;Transfer-Encoding: chunked&quot; -X POST https://databank.illinois.edu/api/dataset/" +
      dataset_key +
      "/datafile -o output.txt</code></pre>",
  );
}

function cancelUpload() {
  console.log("inside cancel upload");

  if (!event) {
    event = window.event; // Older versions of IE use
    // a global reference
    // and not an argument.
  }
  var el = event.target || event.srcElement; // DOM uses 'target';
  // older versions of
  // IE use 'srcElement'

  jQuery(el).parent().remove();
}

function deleteSelected() {
  var numChecked = jQuery("input.checkFile:checked").length;

  if (window.confirm("Are you sure?")) {
    jQuery(".checkFileSelectedCount").html("(" + numChecked + ")");
    jQuery("#checkAllFiles").prop("checked", false);

    jQuery.each(jQuery("input[name='selected_files[]']:checked"), function () {
      remove_file_row_pre_confirm(jQuery(this).val());
    });
  }
}

function handleCheckFileGroupChange() {
  var numChecked = jQuery("input.checkFile:checked").length;

  if (
    typeof numChecked === "undefined" ||
    isNaN(numChecked) ||
    numChecked < 1
  ) {
    numChecked = 0;
  }

  jQuery(".checkFileSelectedCount").html("(" + numChecked + ")");
  jQuery("#checkAllFiles").prop("checked", false);
}

function handleKeywordKeyup() {
  var keywordString = jQuery("#keyword-text").val();
  keywordArr = keywordString.split(";");
  var keyword_count = keywordArr.length;

  jQuery.each(keywordArr, function (_index, keyword) {
    if (keyword.trim().length < 1) {
      keyword_count = keyword_count - 1;
    }
  });

  if (keyword_count > 0) {
    jQuery("#keyword-label").html(
      "Keywords (" + keyword_count + " -- semicolon separated)",
    );
  } else {
    jQuery("#keyword-label").html("Keywords");
    jQuery("#keyword-text").attr(
      "placeholder",
      "[Semicolon separated list of keywords or phrases, e.g.: institutional repositories; file formats]",
    );
  }
}

function setOrgCreators(dataset_id, new_value) {
  if (window.confirm("Are you sure?")) {
    window.onbeforeunload = null;
    jQuery("#dataset_org_creators").val(new_value);
    window.onbeforeunload = null;
    jQuery("#edit_dataset_" + dataset_id).submit();
  }
}

function addReviewerRow() {
  var email = jQuery("#newReviewer").val();
  var reviewerRow =
    "<div class='row'><div class='col-md-1'><div class='pull-right'><input name='reviewer_emails[]' type='checkbox' value='" +
    email +
    "' checked='checked'></div></div><div class='col-md-3'>" +
    email +
    "</div>";
  jQuery(reviewerRow).prependTo("#newReviewersDiv");
  jQuery("#newReviewer").val("");
}

function addInternalEditorRow() {
  var netid = jQuery("#newInternalEditor").val();
  var reviewerRow =
    "<div class='row'><div class='col-md-1'><div class='pull-right'><input name='internal_editor[]' type='checkbox' value='" +
    netid +
    "' checked='checked'></div></div><div class='col-md-3'>" +
    netid +
    "</div>";
  jQuery(reviewerRow).prependTo("#newEditorsDiv");
  jQuery("#newInternalEditor").val("");
}

function addEditorRow() {
  var input = jQuery("#newEditor");
  var email = input.val().trim();
  input.val(email);

  if (email === "" || !input[0].checkValidity()) {
    alert("email address must be in valid format");
    input.trigger("focus");
    return;
  }

  var row = jQuery("<div>", { class: "row" });
  var checkboxColumn = jQuery("<div>", { class: "col-md-1" }).appendTo(row);
  var checkboxContainer = jQuery("<div>", { class: "pull-right" }).appendTo(
    checkboxColumn,
  );
  jQuery("<input>", {
    name: "editor_emails[]",
    type: "checkbox",
    value: email,
    checked: true,
    "aria-label": email,
  }).appendTo(checkboxContainer);
  jQuery("<div>", { class: "col-md-3" }).text(email).appendTo(row);
  row.prependTo("#newEditorsDiv");
  input.val("").trigger("focus");
}

function importFromGlobus() {
  jQuery
    .ajax({
      dataType: "json",
      url: "/datasets/" + dataset_key + "/import_from_globus",
    })
    .done(function (_data, _textStatus, _jqXHR) {
      jQuery("#message").html(
        "<div class='alert alert-alert'><p>Refresh page to see datafiles</p></div>",
      );
    })
    .fail(function (xhr, textStatus, _errorThrown) {
      jQuery("#message").html(
        "<div class='alert alert-alert'><p>Problem ingesting datafiles. " +
          xhr.responseText +
          "</p></div>",
      );
      console.log("error" + textStatus);
      console.log(xhr.responseText);
    });
}

function showReviewModal() {
  jQuery("#review").modal("show");
}

document.addEventListener("DOMContentLoaded", function () {
  var reviewBtn = document.getElementById("review-btn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", function (event) {
      event.preventDefault();
      showReviewModal();
    });
  }
});

jQuery(document).ready(ready);
jQuery(document).on("page:load", ready);
