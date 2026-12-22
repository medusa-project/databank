# spec/controllers/datasets_controller_spec.rb
require 'rails_helper'

RSpec.describe DatasetsController, type: :controller do
  fixtures :users, :datasets, :datafiles
  let(:user) { users(:researcher1) }
  let(:valid_attributes) { { depositor_email: user.email, depositor_name: user.name, corresponding_creator_email: user.email, corresponding_creator_name: user.name } }
  let!(:dataset) { create(:dataset, valid_attributes) }

  before do
    sign_in user
  end

  describe 'GET #index' do
    it 'returns a success response' do
      allow(User).to receive(:find_by).with(email: user.email).and_return(user)
      allow(user).to receive(:datasets_user_can_view).with(user: user).and_return([dataset])
      allow(Dataset).to receive(:filtered_list).and_return([])
      allow(Dataset).to receive(:citation_report).and_return('report body')

      get :index
      expect(response).to be_successful
    end

    it 'assigns depositor-visible datasets for logged in depositors' do
      visible_dataset = [dataset]
      allow(User).to receive(:find_by).with(email: user.email).and_return(user)
      allow(user).to receive(:datasets_user_can_view).with(user: user).and_return(visible_dataset)
      allow(Dataset).to receive(:filtered_list).and_return([])
      allow(Dataset).to receive(:citation_report).and_return('report body')

      get :index

      expect(assigns(:datasets)).to eq(visible_dataset)
    end

    it 'downloads the citation report when requested' do
      allow(User).to receive(:find_by).with(email: user.email).and_return(user)
      allow(user).to receive(:datasets_user_can_view).with(user: user).and_return([dataset])
      allow(Dataset).to receive(:filtered_list).and_return([])
      allow(Dataset).to receive(:citation_report).and_return('report body')

      get :index, params: { download: 'now' }

      expect(response).to be_successful
      expect(response.body).to eq('report body')
      expect(response.headers['Content-Disposition']).to include('report.txt')
    end

    it 'passes search controls and array facets to the search service' do
      allow(User).to receive(:find_by).with(email: user.email).and_return(user)
      allow(user).to receive(:datasets_user_can_view).with(user: user).and_return([dataset])
      allow(Dataset).to receive(:filtered_list).and_return([])
      allow(Dataset).to receive(:citation_report).and_return('report body')
      search_params = {
        q: 'taxi', editor: 'researcher1', sort_by: 'sort_released_asc', page: '2', per_page: '50',
        license_codes: ['CC01'], subjects: ['Technology and Engineering'], depositors: ['researcher1'],
        funder_codes: ['nsf'], visibility_codes: ['public'], external_files: ['true'],
        publication_years: ['2002']
      }

      get :index, params: search_params

      expect(Dataset).to have_received(:filtered_list) do |user_role:, user:, params:|
        expect(params).to eq(search_params.stringify_keys)
        expect(params[:q]).to eq('taxi')
        expect(params[:per_page]).to eq('50')
      end
    end

    it 'ignores malformed facet values without discarding valid search parameters' do
      allow(User).to receive(:find_by).with(email: user.email).and_return(user)
      allow(user).to receive(:datasets_user_can_view).with(user: user).and_return([dataset])
      allow(Dataset).to receive(:filtered_list).and_return([])
      allow(Dataset).to receive(:citation_report).and_return('report body')
      allow(Rails.logger).to receive(:warn).and_call_original

      get :index, params: { q: 'taxi', subjects: 'bad', license_codes: { code: 'CC01' },
                            funder_codes: ['nsf'], publication_years: '' }

      expect(response).to be_successful
      expect(Rails.logger).to have_received(:warn).with(
        'Ignoring malformed dataset search filters: license_codes, subjects, publication_years'
      )
      expect(Dataset).to have_received(:filtered_list) do |user_role:, user:, params:|
        expect(params).to eq({ 'q' => 'taxi', 'funder_codes' => ['nsf'] })
      end
    end
  end

  describe 'GET #show' do
    it 'returns a success response' do
      get :show, params: { id: dataset.to_param }
      expect(response).to be_successful
    end

    it 'redirects the special share-code dataset to the replacement dataset' do
      special = create(:dataset, key: 'IDB-5266692')

      get :show, params: { id: special.to_param, code: 'secret-code' }

      expect(response).to redirect_to(dataset_path('IDB-1985555', code: 'secret-code'))
    end

    it 'marks the dataset as shared by link when the provided code matches' do
      dataset.create_share_code(id: dataset.id)

      get :show, params: { id: dataset.to_param, code: dataset.current_share_code }

      expect(assigns(:shared_by_link)).to eq(true)
    end
  end

  describe 'GET #new' do
    it 'returns a success response' do
      get :new
      expect(response).to be_successful
    end
  end

  describe 'GET #edit' do
    it 'returns a success response' do
      get :edit, params: { id: dataset.to_param }
      expect(response).to be_successful
    end

    context 'for a curator' do
      render_views

      it 'places initially hidden cloud import notification panels beside their guidance' do
        sign_in create(:user, :admin)
        get :edit, params: { id: dataset.to_param }

        document = Nokogiri::HTML(response.body)
        ["google-drive", "box"].each do |prefix|
          section = document.at_css("##{prefix}-import-guidance + ##{prefix}-imports")
          expect(section).to be_present
          expect(section.parent["class"]).to include("col-md-7")
          expect(section.at_css("##{prefix}-import-notices[hidden] h3").text)
            .to include("import notifications")
          expect(section.at_css("##{prefix}-error[role='alert']")).to be_present
          expect(section.at_css("##{prefix}-import-notices ##{prefix}-error")).to be_nil
        end
      end
    end
  end

  describe 'GET #pre_deposit' do
    it 'returns success and assigns pre-deposit title' do
      get :pre_deposit

      expect(response).to be_successful
      expect(assigns(:dataset)).to be_a_new(Dataset)
      expect(assigns(:title)).to eq('Pre-Deposit Considerations')
    end
  end

  describe 'GET #pre_version' do
    it 'returns success and assigns previous dataset by id' do
      get :pre_version, params: { id: dataset.to_param }

      expect(response).to be_successful
      expect(assigns(:previous)).to eq(dataset)
      expect(assigns(:dataset)).to be_a_new(Dataset)
      expect(assigns(:title)).to eq('New Version')
    end
  end

  describe 'POST #create' do
    context 'with valid params' do
      it 'creates a new Dataset' do
        expect {
          post :create, params: { dataset: attributes_for(:dataset) }
        }.to change(Dataset, :count).by(1)
      end

      it 'redirects to the created dataset' do
        post :create, params: { dataset: attributes_for(:dataset) }
        expect(response).to redirect_to(edit_dataset_path(Dataset.last))
      end
    end

    context 'with invalid params' do
      it 'returns a success response (i.e., to display the "new" template)' do
        post :create, params: { dataset: { dataset_version: nil } }
        expect(response).to be_successful
      end
    end
  end

  describe 'PUT #update' do
    context 'with valid params' do
      let(:new_attributes) {
        { title: 'New Title' }
      }

      it 'updates the requested dataset' do
        put :update, params: { id: dataset.to_param, dataset: new_attributes }
        dataset.reload
        expect(dataset.title).to eq('New Title')
      end

      it 'redirects to the dataset' do
        put :update, params: { id: dataset.to_param, dataset: new_attributes }
        expect(response).to redirect_to(dataset_path(dataset))
      end
    end

    context 'with invalid params' do
      it 'returns a success response (i.e., to display the "edit" template)' do
        put :update, params: { id: dataset.to_param, dataset: attributes_for(:dataset, dataset_version: nil) }
        expect(response).to be_successful
      end
    end
  end

  describe 'POST #copy_version_files' do
    it 'initiates file copy process' do
      post :copy_version_files, params: { id: dataset.to_param, dataset: { version_files_attributes: { '0' => { selected: true } } } }
      expect(response).to be_successful
    end
  end

  # assumes that the to be copied to the globus ingest directory is already in the draft directory, setup during load fixtures
  describe 'POST #import_from_globus' do
    context 'with file object in globus import directory' do
      before do
        dataset.copy_to_globus_ingest_dir(source_root_name: 'draft', source_key: 'testf/sample_file.txt')
      end
      after do
        dataset.delete_from_globus_ingest_dir(storage_key: 'testf/sample_file.txt')
      end
      it 'imports dataset from globus' do
        post :import_from_globus, params: { id: dataset.to_param }
        expect(response).to be_successful
      end
    end

    it 'returns unprocessable content when import raises an error' do
      allow_any_instance_of(Dataset).to receive(:import_from_globus).and_raise(StandardError, 'globus failure')

      post :import_from_globus, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(JSON.parse(response.body)).to eq('error' => 'globus failure')
    end
  end

  describe 'POST #publish' do
    context 'with valid draft dataset, valid logged_in user' do 
      it 'publishes the dataset' do        
        # assumes that the dataset exists and is in draft state, setup during load fixtures
        draft1 = Dataset.find_by(key: "TESTIDB-1423696")
        # visit the dataset show page
        get :show, params: { id: draft1.to_param }
        expect(response).to be_successful
        draft1.store_agreement
        post :publish, params: { id: draft1.to_param }
        expect(response.status).to eq(302)
      end
      after do
        draft1 = Dataset.find_by(key: "TESTIDB-1423696")
        draft1.publication_state = Databank::PublicationState::DRAFT
        draft1.identifier = ""
        draft1.save
        expect(draft1.publication_state).to eq(Databank::PublicationState::DRAFT)
        expect(draft1.identifier).to eq("")
      end
    end
  end

  describe 'POST #validate_change2published' do
    it 'validates change to published' do
      post :validate_change2published, params: { id: dataset.to_param }
      expect(response).to be_successful
    end
  end

  describe 'POST #share' do
    it 'creates a share link' do
      draft1 = Dataset.find_by(key: "TESTIDB-1423696")
      post :share, params: { id: draft1.to_param }
      expect(response.status).to eq(302)
    end

    it 'returns the share link for json requests when a code exists' do
      allow_any_instance_of(Dataset).to receive(:current_share_code).and_return('share-code')
      allow_any_instance_of(Dataset).to receive(:sharing_link).and_return('https://example.test/share')

      post :share, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq('private_share_link' => 'https://example.test/share')
    end

    it 'returns unprocessable content for json requests when no share code can be generated' do
      allow_any_instance_of(Dataset).to receive(:current_share_code).and_return(nil)
      allow_any_instance_of(Dataset).to receive(:create_share_code)

      post :share, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(JSON.parse(response.body)).to eq('private_share_link' => nil)
    end
  end

  describe 'POST #remove_sharing_link' do
    it 'removes the sharing link' do
      post :remove_sharing_link, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end

    it 'returns ok in json when share code is removed' do
      share_code = dataset.create_share_code(id: dataset.id)

      post :remove_sharing_link, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
      expect(ShareCode.find_by(id: share_code.id)).to be_nil
    end

    it 'returns unprocessable content in json when there is no share code' do
      allow(Rails.logger).to receive(:warn)

      post :remove_sharing_link, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(JSON.parse(response.body)).to eq('error' => 'Unexpected Error')
    end
  end

  describe 'POST #suppress_changelog' do
    it 'suppresses the changelog' do
      sign_in users(:curator1)
      post :suppress_changelog, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end
  end

  describe 'POST #unsuppress_changelog' do
    it 'unsuppresses the changelog' do
      sign_in users(:curator1)
      post :unsuppress_changelog, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end
  end

  describe 'POST #temporarily_suppress_files' do
    it 'temporarily suppresses files' do
      sign_in users(:curator1)
      post :temporarily_suppress_files, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end
  end

  describe 'POST #temporarily_suppress_metadata' do
    it 'temporarily suppresses metadata' do
      sign_in users(:curator1)
      post :temporarily_suppress_metadata, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end

    it 'returns ok in json when save succeeds but update_doi fails' do
      sign_in users(:curator1)
      allow_any_instance_of(Dataset).to receive(:save).and_return(true)
      allow_any_instance_of(Dataset).to receive(:update_doi).and_return(false)

      post :temporarily_suppress_metadata, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
    end

    it 'returns unprocessable content in json when save fails' do
      sign_in users(:curator1)
      errors = double(as_json: { hold_state: ['invalid'] })
      allow_any_instance_of(Dataset).to receive(:save).and_return(false)
      allow_any_instance_of(Dataset).to receive(:errors).and_return(errors)

      post :temporarily_suppress_metadata, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe 'POST #unsuppress' do
    it 'unsuppresses the dataset' do
      sign_in users(:curator1)
      post :unsuppress, params: { id: dataset.to_param }
      expect(response.status).to eq(302)
    end

    it 'returns ok in json when save succeeds but update_doi fails' do
      sign_in users(:curator1)
      allow_any_instance_of(Dataset).to receive(:save).and_return(true)
      allow_any_instance_of(Dataset).to receive(:update_doi).and_return(false)

      post :unsuppress, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
    end
  end

  describe 'POST #request_review' do
    it 'requests a review' do
      post :request_review, params: { id: dataset.to_param }
      expect(response).to be_successful
    end
  end

  describe 'GET #get_new_token' do
    it 'gets a new token' do
      get :get_new_token, params: { id: dataset.to_param }
      expect(response).to be_successful
    end
  end

  describe 'GET #get_current_token' do 
    it 'gets the current token' do
      get :get_current_token, params: { id: dataset.to_param }
      expect(response).to be_successful
    end

    it 'returns none when the dataset has no current token' do
      allow_any_instance_of(Dataset).to receive(:current_token).and_return(nil)

      get :get_current_token, params: { id: dataset.to_param }, format: :json

      expect(response).to be_successful
      expect(JSON.parse(response.body)).to eq('token' => 'none')
    end
  end

  describe 'PATCH #update_permissions' do
    before do
      allow(controller).to receive(:authorize!).with(:manage, dataset)
    end

    it 'updates permissions and redirects when the dataset saves' do
      expect(UserAbility).to receive(:update_permissions).with(dataset.key, ['reviewer@example.org'], ['editor@example.org'])
      allow_any_instance_of(Dataset).to receive(:save).and_return(true)

      patch :update_permissions, params: { id: dataset.to_param, reviewer_emails: ['reviewer@example.org'], editor_emails: ['editor@example.org'] }

      expect(response).to redirect_to(dataset_path(dataset.key))
      expect(flash[:notice]).to eq('Permissions updated.')
    end

    it 'returns unprocessable content in json when the dataset save fails' do
      errors = double(as_json: { key: ['invalid'] })
      allow_any_instance_of(Dataset).to receive(:save).and_return(false)
      allow_any_instance_of(Dataset).to receive(:errors).and_return(errors)
      allow(UserAbility).to receive(:update_permissions)

      patch :update_permissions, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe 'GET #download_endNote_XML' do
    it 'downloads the endNote XML' do
      released1 = Dataset.find_by(key: "TESTIDB-5920542")
      get :download_endNote_XML, params: { id: released1.to_param }
      expect(response).to be_successful
    end
  end

  describe 'GET #confirmation_message' do
    context 'with a dataset that has been published' do
      it 'returns a success response' do
        released1 = Dataset.find_by(key: "TESTIDB-5920542")
        get :confirmation_message, params: { id: released1.to_param }
        expect(response).to be_successful
      end
      it 'returns a success response with JSON format' do
        released1 = Dataset.find_by(key: "TESTIDB-5920542")
        get :confirmation_message, params: { id: released1.to_param }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        released1 = Dataset.find_by(key: "TESTIDB-5920542")
        get :confirmation_message, params: { id: released1.to_param }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("This action will make your updates to the dataset record <strong>public</strong>")
      end
    end
    context 'with a dataset that has not been published' do
      it 'returns a success response' do
        draft1 = Dataset.find_by(key: "TESTIDB-1423696")
        get :confirmation_message, params: { id: draft1.to_param }
        expect(response).to be_successful
      end
      it 'returns a success response with JSON format' do
        draft1 = Dataset.find_by(key: "TESTIDB-1423696")
        get :confirmation_message, params: { id: draft1.to_param }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        draft1 = Dataset.find_by(key: "TESTIDB-1423696")
        get :confirmation_message, params: { id: draft1.to_param }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("This action will make the dataset <strong>public</strong>.")
      end
    end
    context 'with a dataset that is file embargoed' do
      it 'returns a success response' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param }
        expect(response).to be_successful
      end
      it 'returns a success response with JSON format' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("<h4>This action will make your updates to the dataset record <strong>public</strong>")
      end
    end
    context 'with a new embargo state param of Databank::PublicationState::Embargo::FILE' do
      it 'returns a success response with JSON format' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param, new_embargo_state: Databank::PublicationState::Embargo::FILE }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param, new_embargo_state: Databank::PublicationState::Embargo::FILE }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("This action will make your updates to the dataset record <strong>public</strong>")
      end
    end
    context 'with a new embargo state param of Databank::PublicationState::Embargo::METADATA' do
      it 'returns a success response with JSON format' do
        released1 = Dataset.find_by(key: "TESTIDB-5920542")
        get :confirmation_message, params: { id: released1.to_param, new_embargo_state: Databank::PublicationState::Embargo::METADATA, release_date: Date.current + 1.month }, format: :json
        puts "metadata embargoed new param test"
        puts response.body
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        released1 = Dataset.find_by(key: "TESTIDB-5920542")
        get :confirmation_message, params: { id: released1.to_param, new_embargo_state: Databank::PublicationState::Embargo::METADATA, release_date: Date.current + 1.month }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("This action will remove the dataset from <strong>public</strong> availability.")
      end
    end
    context 'with an invalid new embargo state param' do
      it 'returns a success response with JSON format' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param, new_embargo_state: 'invalid' }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
      it 'returns a message that includes specific text' do
        embargoed1 = Dataset.find_by(key: "TESTIDB-5720850")
        get :confirmation_message, params: { id: embargoed1.to_param, new_embargo_state: 'invalid' }
        message = JSON.parse(response.body)["message"] rescue response.body
        expect(message).to include("This action will make your updates to the dataset record <strong>public</strong>")
      end
    end
  end

  describe 'DELETE #destroy' do
    context 'when the dataset exists' do
      it 'destroys the requested dataset' do
        dataset = Dataset.create! valid_attributes
        expect {
          delete :destroy, params: { id: dataset.to_param }
        }.to change(Dataset, :count).by(-1)
      end
    end
  end

  describe 'POST #update_permissions' do
    let(:reviewer_emails) { ['researcher2@mailinator.com'] }
    let(:editor_emails) { ['researcher3@mailinator.com'] }

    before do
      sign_in users(:curator1)
      allow(UserAbility).to receive(:update_permissions)
    end

    context 'with valid params' do
      it 'updates the permissions' do
        post :update_permissions, params: { id: dataset.to_param, reviewer_emails: reviewer_emails, editor_emails: editor_emails }
        expect(UserAbility).to have_received(:update_permissions).with(dataset.key, reviewer_emails, editor_emails)
        expect(response).to redirect_to(dataset_path(dataset.key))
        expect(flash[:notice]).to eq('Permissions updated.')
      end

      it 'returns a success response with JSON format' do
        post :update_permissions, params: { id: dataset.to_param, reviewer_emails: reviewer_emails, editor_emails: editor_emails }, format: :json
        expect(response).to have_http_status(:ok)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
    end

    context 'with invalid params' do
      before do
        allow_any_instance_of(Dataset).to receive(:save).and_return(false)
      end

      it 'redirects to the dataset with an alert' do
        post :update_permissions, params: { id: dataset.to_param, reviewer_emails: reviewer_emails, editor_emails: editor_emails }
        expect(response).to redirect_to(dataset_path(dataset.key))
        expect(flash[:alert]).to eq('Error attempting to update permissions.')
      end

      it 'returns an unprocessable entity response with JSON format' do
        post :update_permissions, params: { id: dataset.to_param, reviewer_emails: reviewer_emails, editor_emails: editor_emails }, format: :json
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.content_type).to eq('application/json; charset=utf-8')
      end
    end
  end

  describe 'POST #suppression_action' do
    before do
      allow(controller).to receive(:authorize!).and_return(true)
    end

    it 'redirects to the requested suppression action' do
      post :suppression_action, params: { id: dataset.to_param, suppression_action: 'temporarily_suppress_files' }

      expect(response).to redirect_to(action: 'temporarily_suppress_files')
    end
  end

  describe 'GET #review_requests' do
    before do
      allow(controller).to receive(:authorize!).with(:manage, instance_of(Dataset)).and_return(true)
    end

    it 'builds a new review request for the dataset' do
      get :review_requests, params: { id: dataset.to_param }

      expect(response).to be_successful
      expect(assigns(:review_request)).to be_a(ReviewRequest)
      expect(assigns(:review_request).dataset_key).to eq(dataset.key)
    end
  end

  describe 'GET #version_controls' do
    before do
      allow(controller).to receive(:authorize!).with(:manage, instance_of(Dataset)).and_return(true)
    end

    it 'assigns previous dataset reference' do
      allow_any_instance_of(Dataset).to receive(:previous_idb_dataset).and_return(nil)

      get :version_controls, params: { id: dataset.to_param }

      expect(response).to be_successful
      expect(assigns(:previous)).to be_nil
    end
  end

  describe 'GET #citation_text' do
    it 'returns plain text citation in json' do
      allow_any_instance_of(Dataset).to receive(:plain_text_citation).and_return('Sample Citation')

      get :citation_text, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq('citation' => 'Sample Citation')
    end
  end

  describe 'GET #download_link' do
    let!(:download_datafile) { create(:datafile, dataset: dataset, web_id: 'abc123') }

    before do
      dataset.update!(identifier: '10.13012/B2IDB-DOWNLOAD_V1')
    end

    it 'returns error when no web_ids are provided' do
      get :download_link, params: { id: dataset.to_param }, format: :json

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq('status' => 'error', 'error' => 'no web_ids in request')
    end

    ['', '  ~  '].each do |web_ids|
      it "returns an error without calling the downloader for #{web_ids.inspect}" do
        expect(DownloaderClient).not_to receive(:datafiles_download_hash)

        get :download_link, params: { id: dataset.to_param, web_ids: web_ids }, format: :json

        expect(response).to have_http_status(:ok)
        expect(JSON.parse(response.body)).to eq('status' => 'error', 'error' => 'no web_ids after split')
      end
    end

    it 'returns ok url and total_size when downloader client succeeds' do
      allow(DownloaderClient).to receive(:datafiles_download_hash).and_return(
        status: 'ok', download_url: 'https://dl.example/file.zip', total_size: 123
      )
      allow_any_instance_of(Datafile).to receive(:record_download)

      get :download_link, params: { id: dataset.to_param, web_ids: 'abc123' }, format: :json

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq(
        'status' => 'ok',
        'url' => 'https://dl.example/file.zip',
        'total_size' => 123
      )
    end

    it 'returns error payload when downloader client returns error' do
      allow(DownloaderClient).to receive(:datafiles_download_hash).and_return(
        status: 'error', error: 'internal error downloading files'
      )

      get :download_link, params: { id: dataset.to_param, web_ids: 'abc123' }, format: :json

      expect(response).to have_http_status(:ok)
      expect(JSON.parse(response.body)).to eq(
        'status' => 'error',
        'error' => 'internal error downloading files'
      )
    end
  end

  describe 'GET #confirm_review' do
    it 'returns a successful response' do
      get :confirm_review, params: { id: dataset.to_param }

      expect(response).to be_successful
    end
  end
end
