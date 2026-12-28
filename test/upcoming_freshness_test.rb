require 'date'

ENV['TZ'] = 'America/Los_Angeles'
as_of = Date.iso8601(ENV.fetch('QIFA_AS_OF', Date.today.iso8601))
root = File.expand_path('../_site', __dir__)
%w[upcoming/index.html en/upcoming/index.html zh-hant/upcoming/index.html].each do |path|
  html = File.read(File.join(root, path))
  dates = html.scan(/📅\s+(\d{1,2}\/\d{1,2}\/\d{4})/).flatten
  dates.each do |value|
    date = Date.strptime(value, '%m/%d/%Y')
    abort "Stale upcoming event on #{path}: #{value}" if date < as_of
  end
end
puts "PASS: upcoming lists contain no events before #{as_of} Pacific"
