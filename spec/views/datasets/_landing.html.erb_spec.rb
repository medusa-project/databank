require 'rails_helper'

RSpec.describe "datasets/_landing", type: :view do
  let(:publication_state) { Databank::PublicationState::RELEASED }
  let(:manager) { false }
  let(:dataset) do
    double(
      title: "Test dataset",
      key: "TESTIDB-1",
      publication_state: publication_state,
      structured_data: "",
      has_newer_version?: false,
      external_files?: false,
      metadata_public?: false,
      hold_state: Databank::PublicationState::TempSuppress::NONE,
      suppress_changelog: false
    )
  end

  before do
    assign(:dataset, dataset)
    assign(:datacite_fabrica_url, "https://doi.test.datacite.org/")
    allow(view).to receive(:can?).and_return(false)
    allow(view).to receive(:can?).with(:manage, dataset).and_return(manager)
    stub_template "datasets/_download_link_modal.html.erb" => ""
    stub_template "datasets/_confirm_deposit_modal.html.erb" => ""
    stub_template "datasets/_metadata_restriction_alert.html.erb" => ""
    stub_template "datasets/_show_changelog.html.erb" => ""
  end

  it "renders the landing page without curator links for non-curators" do
    render

    expect(rendered).to have_css("h1", text: "Test dataset")
    expect(rendered).to have_css("#main-show-div")
    expect(rendered).not_to have_link("DataCite Info")
  end

  context "for a curator" do
    let(:manager) { true }

    it "shows the DataCite link for a released dataset" do
      render

      expect(rendered).to have_link("DataCite Info", href: "/datasets/TESTIDB-1/datacite")
      expect(rendered).to have_css("#main-show-div")
    end

    context "for a draft dataset" do
      let(:publication_state) { Databank::PublicationState::DRAFT }

      it "shows curator controls without the DataCite link" do
        render

        expect(rendered).to have_link("Permissions", href: "/datasets/TESTIDB-1/permissions")
        expect(rendered).not_to have_link("DataCite Info")
        expect(rendered).to have_css("#main-show-div")
      end
    end
  end
end
